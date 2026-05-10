# AWS Deployment Guide — Grace Pointe CDC
## From Local Dev to Live Production Site

This guide walks through every step to get this site live on AWS with a real domain name — including how to eventually migrate to the daycare's own domain if they want it.

---

## Overview of What We're Building

```
Users
  │
  ▼
Route 53 (DNS)
  │
  ▼
CloudFront (HTTPS, CDN, caching)
  ├──▶  S3 Bucket (React frontend static files)
  └──▶  Application Load Balancer ──▶ ECS Fargate (FastAPI backend)
                                              │
                                              ▼
                                        AWS SES (contact form emails)
```

**Cost estimate (light traffic):** ~$5–15/month
- S3: ~$0.50
- CloudFront: ~$1–3
- ECS Fargate (512 CPU / 1GB RAM): ~$8–12
- ALB: ~$16 (or use API Gateway to reduce cost — see Step 5B)
- Route 53: $0.50/hosted zone + domain registration
- ACM certificate: Free

---

## Prerequisites

Install these tools on your machine before starting:

```bash
# AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# Configure with your AWS account credentials
aws configure
# Enter: Access Key ID, Secret Access Key, Region (us-east-1), Output (json)
```

You'll need an AWS account with billing enabled. Create one at https://aws.amazon.com if you don't have one.

---

## Step 1 — Register a Domain (or use existing hosting)

### Option A — Register a new domain in Route 53 (easiest, ~$12–15/year for .com)

1. Go to **AWS Console → Route 53 → Domains → Register domain**
2. Search for your desired domain (e.g. `gracepointecdc.com`)
3. Add to cart → fill in registrant contact info → purchase
4. AWS automatically creates a Hosted Zone for the domain (~10 minutes to activate)

### Option B — Use an existing domain registered elsewhere (GoDaddy, Namecheap, etc.)

1. Go to **AWS Console → Route 53 → Hosted zones → Create hosted zone**
2. Enter your domain name → Create
3. Copy the 4 **NS (nameserver) records** AWS gives you
4. Log in to your registrar (GoDaddy, Namecheap, etc.)
5. Find "Nameservers" or "DNS Management" for your domain
6. Replace the existing nameservers with the 4 AWS NS records
7. Wait 15 minutes–48 hours for DNS propagation

> After this step, Route 53 controls all DNS for the domain regardless of where it was registered.

---

## Step 2 — Request an SSL Certificate (ACM)

> ⚠️ Must be done in **us-east-1 (N. Virginia)** — CloudFront only accepts certificates from this region.

1. Go to **AWS Console → Certificate Manager** (make sure region is `us-east-1`)
2. Click **Request** → Request a public certificate
3. Add domain names:
   - `yourdomain.com`
   - `www.yourdomain.com`
4. Validation method: **DNS validation** (recommended)
5. Click **Request**
6. On the next screen, click **Create records in Route 53** — AWS adds the validation CNAME records automatically
7. Wait 2–5 minutes → Status changes to **Issued** ✅

---

## Step 3 — Build & Deploy the Frontend to S3

### 3A — Build the React app

```bash
cd frontend

# Set the production API URL (your future domain)
echo "VITE_API_URL=https://yourdomain.com" > .env.production

npm run build
# Output: frontend/dist/
```

### 3B — Create an S3 bucket

```bash
# Replace 'yourdomain.com' with your actual domain
aws s3 mb s3://yourdomain.com --region us-east-1

# Block all public access (CloudFront will serve it, not S3 directly)
aws s3api put-public-access-block \
  --bucket yourdomain.com \
  --public-access-block-configuration \
  "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
```

### 3C — Upload the build

```bash
aws s3 sync frontend/dist/ s3://yourdomain.com --delete
```

---

## Step 4 — Set Up CloudFront

### 4A — Create the distribution

1. **AWS Console → CloudFront → Create distribution**
2. **Origin domain:** Select your S3 bucket (`yourdomain.com.s3.amazonaws.com`)
3. **Origin access:** Select **Origin access control settings (recommended)**
   - Click **Create new OAC** → Create
   - Copy the bucket policy it shows you (you'll need it in step 4B)
4. **Viewer protocol policy:** Redirect HTTP to HTTPS
5. **Allowed HTTP methods:** GET, HEAD
6. **Cache policy:** CachingOptimized
7. **Compress objects automatically:** Yes
8. **Price class:** Use all edge locations (best performance) or US/Canada/Europe (cheapest)
9. **Alternate domain names (CNAMEs):** Add both:
   - `yourdomain.com`
   - `www.yourdomain.com`
10. **Custom SSL certificate:** Select the ACM certificate you created in Step 2
11. **Default root object:** `index.html`
12. Click **Create distribution** (takes ~10 minutes to deploy globally)

### 4B — Add S3 bucket policy (to allow CloudFront access)

1. Go to **S3 → your bucket → Permissions → Bucket policy**
2. Paste the policy CloudFront showed you in step 4A, or use this template:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCloudFrontServicePrincipal",
      "Effect": "Allow",
      "Principal": {
        "Service": "cloudfront.amazonaws.com"
      },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::yourdomain.com/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::YOUR_ACCOUNT_ID:distribution/YOUR_DISTRIBUTION_ID"
        }
      }
    }
  ]
}
```

### 4C — Fix SPA routing (critical — otherwise page refreshes return 403)

1. **CloudFront → your distribution → Error pages → Create custom error response**
2. Add two rules:
   - HTTP error code: **403** → Response page path: `/index.html` → HTTP response code: **200**
   - HTTP error code: **404** → Response page path: `/index.html` → HTTP response code: **200**

---

## Step 5 — Deploy the Backend (FastAPI)

You have two options. **5A (ECS Fargate)** is more robust. **5B (Lambda)** is cheaper for low traffic.

---

### Option 5A — ECS Fargate (recommended for always-on)

#### Create an ECR repository and push the Docker image

```bash
# Authenticate Docker with ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  $(aws sts get-caller-identity --query Account --output text).dkr.ecr.us-east-1.amazonaws.com

# Create the repository
aws ecr create-repository --repository-name grace-pointe-backend --region us-east-1

# Build and tag the image
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
docker build -t grace-pointe-backend ./backend
docker tag grace-pointe-backend:latest \
  $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/grace-pointe-backend:latest

# Push to ECR
docker push $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/grace-pointe-backend:latest
```

#### Create the ECS Fargate service (AWS Console)

1. **ECS → Clusters → Create cluster** → Name: `grace-pointe` → Fargate → Create
2. **ECS → Task Definitions → Create new task definition**
   - Launch type: **Fargate**
   - Task size: **0.5 vCPU / 1 GB memory**
   - Container: Add container
     - Image URI: `YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/grace-pointe-backend:latest`
     - Port: `8000`
     - Environment variables (add each):
       - `ALLOWED_ORIGINS` = `https://yourdomain.com,https://www.yourdomain.com`
       - `SES_ENABLED` = `true` (after Step 6)
       - `SES_FROM_EMAIL` = `noreply@yourdomain.com`
       - `SES_TO_EMAIL` = `gpcdm@indygracepointe.org`
       - `AWS_REGION` = `us-east-1`
3. **ECS → Clusters → grace-pointe → Services → Create**
   - Launch type: Fargate
   - Task definition: the one you just created
   - Desired tasks: 1
   - Load balancer: **Application Load Balancer** → Create new
     - Listener: HTTPS 443 (attach the ACM cert)
     - Target group: port 8000, health check path `/api/health`

#### Route `/api/*` through CloudFront to the ALB

1. **CloudFront → your distribution → Origins → Create origin**
   - Origin domain: your ALB DNS name (e.g. `grace-pointe-alb-123.us-east-1.elb.amazonaws.com`)
   - Protocol: HTTPS only
2. **Behaviors → Create behavior**
   - Path pattern: `/api/*`
   - Origin: your ALB origin
   - Cache policy: **CachingDisabled**
   - Origin request policy: **AllViewer**
   - Allowed methods: GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE

---

### Option 5B — AWS Lambda + API Gateway (cheaper for low traffic, ~$0–2/month)

```bash
# Install Mangum adapter
cd backend
source .venv/bin/activate
pip install mangum
echo "mangum==0.17.0" >> requirements.txt
```

Add to the bottom of `backend/main.py`:
```python
# Lambda handler (only used in AWS Lambda deployment)
from mangum import Mangum
handler = Mangum(app, lifespan="off")
```

Deploy using AWS SAM:
```bash
# Install SAM CLI
pip install aws-sam-cli

# Initialize and deploy
sam init  # Follow prompts, choose Python 3.12
sam build
sam deploy --guided
```

Then point CloudFront `/api/*` behavior at the API Gateway URL instead of an ALB.

---

## Step 6 — Enable Email via AWS SES

1. **AWS Console → SES → Verified identities → Create identity**
   - Choose **Domain** → enter `yourdomain.com` → Create
   - AWS shows DNS records to add — click **Publish DNS records to Route 53** (automatic)
   - Wait ~5 minutes → Status: **Verified** ✅

2. **Request production access** (get out of sandbox):
   - SES → Account dashboard → **Request production access**
   - Fill out the form (explain it's for a daycare contact form, low volume)
   - Usually approved within 24 hours

3. **Update ECS environment variables** (or Lambda):
   - `SES_ENABLED` = `true`
   - `SES_FROM_EMAIL` = `noreply@yourdomain.com`
   - `SES_TO_EMAIL` = `gpcdm@indygracepointe.org`

4. **IAM role for ECS task** — attach this policy to the ECS task role:
   ```json
   {
     "Effect": "Allow",
     "Action": ["ses:SendEmail", "ses:SendRawEmail"],
     "Resource": "*"
   }
   ```

---

## Step 7 — Point Your Domain to CloudFront (DNS)

1. **Route 53 → Hosted zones → your domain → Create record**
   - Record name: *(leave blank for root domain)*
   - Record type: **A**
   - Alias: **Yes**
   - Route traffic to: **Alias to CloudFront distribution**
   - Select your distribution
   - Create record

2. Repeat for `www`:
   - Record name: `www`
   - Record type: **A**
   - Alias to CloudFront distribution → same distribution
   - Create record

3. **Wait 5–15 minutes** → visit `https://yourdomain.com` — the site is live! 🎉

---

## Step 8 — Future Deployments (updating the site)

Whenever you make code changes:

```bash
# Frontend — rebuild and sync to S3
cd frontend
npm run build
aws s3 sync dist/ s3://yourdomain.com --delete

# Invalidate CloudFront cache so changes are live immediately
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"

# Backend — rebuild and push new image, then force new ECS deployment
docker build -t grace-pointe-backend ./backend
docker tag grace-pointe-backend:latest $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/grace-pointe-backend:latest
docker push $ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/grace-pointe-backend:latest
aws ecs update-service --cluster grace-pointe --service grace-pointe-service --force-new-deployment
```

> **Tip:** Once you're comfortable, these steps can be automated with GitHub Actions CI/CD. Happy to set that up separately.

---

## Using the Daycare's Own Domain (gracepointechurchedu.org or similar)

If Grace Pointe already has a domain (e.g. `indygracepointe.org`) and wants to use it (or a subdomain like `childcare.indygracepointe.org`) for the CDC site, here are the two paths:

### Option A — Use a subdomain of their existing domain (non-disruptive, easiest)

This leaves their main site untouched. You just add one DNS record to their existing provider.

1. Decide on a subdomain: e.g. `childcare.indygracepointe.org` or `cdc.indygracepointe.org`
2. Request an ACM certificate for that subdomain (Step 2 above, using `childcare.indygracepointe.org`)
3. Add the certificate's CNAME validation record wherever their DNS is currently managed (GoDaddy, church IT, etc.)
4. Once issued, add to CloudFront as an alternate domain name
5. Ask their DNS admin to add one **CNAME record**:
   - Name: `childcare`
   - Value: your CloudFront distribution domain (e.g. `d1abc123.cloudfront.net`)
6. Done — the site is live at `https://childcare.indygracepointe.org`

**Their main site (`indygracepointe.org`) is completely unaffected.**

### Option B — Move the root domain to Route 53 (full control)

If they want `indygracepointe.org` itself (not a subdomain) to point to the CDC site:

1. Transfer DNS management to Route 53 following Step 1 → Option B above
2. This requires access to their registrar (GoDaddy, etc.) to change nameservers
3. Their church IT / webmaster would need to agree to this and hand over the nameserver change
4. You'd then manage all DNS for the domain — including keeping any existing subdomains working

> **Recommendation:** Start with a new domain you control (e.g. `gracepointecdc.com`). Once the daycare is happy with the site and ready to make it official, do a clean migration to their preferred domain. That way you can develop and test without touching their existing web presence.

---

## Checklist Before Going Live

- [ ] All `// TODO` items in `siteContent.ts` reviewed with daycare owner
- [ ] Enrollment PDFs hosted and linked (Step: update `ENROLLMENT.documents` hrefs)
- [ ] Google Maps embed added to contact page (get embed iframe from Google Maps → Share → Embed)
- [ ] SES email verified and out of sandbox
- [ ] ACM certificate issued
- [ ] CloudFront SPA error pages configured (403/404 → index.html)
- [ ] `/api/health` returns `{"status":"healthy"}` from production URL
- [ ] Contact form tested end-to-end (submission → email received at `gpcdm@indygracepointe.org`)
- [ ] Site tested on mobile (iOS Safari, Android Chrome)
- [ ] Favicon shows correctly in browser tab
- [ ] `www.yourdomain.com` redirects to `yourdomain.com` (or vice versa)
