# Client Site Blueprint

A reusable template for spinning up a full **React + FastAPI + AWS** client website.

## Stack
| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| Backend | FastAPI + Mangum (Lambda adapter) |
| Infra | AWS CDK (TypeScript) |
| Hosting | S3 + CloudFront + ACM + Route 53 |
| API | Lambda + API Gateway HTTP API |
| Email | SES (domain identity) |
| Security | WAF (optional, managed rule sets) |

**Cost:** ~$0.50–2.50/mo without WAF, ~$5.50–7.50/mo with WAF.

---

## New Client Checklist

### 1 — Copy the repo
```bash
git clone git@github.com:OGFlash/grace-pointe-child-development.git my-new-client
cd my-new-client
rm -rf .git && git init
```

### 2 — Update the single config file
Edit **`infrastructure/client.config.ts`** — every field is documented inline.

Key fields:
- `projectSlug` — used for all AWS resource names (e.g. `"acme-plumbing"`)
- `awsProfile` — AWS CLI profile (`~/.aws/credentials`)
- `awsAccount` — AWS account ID
- `domain` — client's domain (must have a Route 53 hosted zone)
- `contactEmailTo` — where contact form emails go
- `sesEnabled` — set `false` until SES production access is approved

### 3 — Update site content
Edit **`frontend/src/content/siteContent.ts`** — all text, phone, email, hours, gallery images.

### 4 — Add photos
Drop client photos into **`frontend/public/images/`** and reference them in `siteContent.ts`.

### 5 — Set up AWS
```bash
# Create AWS profile for the client
aws configure --profile <projectSlug>

# Bootstrap CDK (only needed once per AWS account)
cd infrastructure
npx cdk bootstrap --profile <projectSlug>
```

### 6 — Deploy everything
```bash
# From repo root:
./deploy.sh
```

This will:
1. Package the Lambda (`backend/lambda.zip`)
2. Build the React frontend (`frontend/dist/`)
3. CDK deploy — creates all AWS infrastructure
4. Sync `frontend/dist/` to S3
5. Invalidate CloudFront cache

### 7 — SES setup (contact form email)
- CDK creates the SES domain identity automatically
- Add the DKIM CNAME records output by CDK to Route 53 (CDK does this automatically if Route 53 hosted zone is in the same account)
- Submit SES production access request in the AWS console
- Once approved, set `sesEnabled: true` in `client.config.ts` and re-run `./deploy.sh --infra-only`

---

## Partial Deploys
```bash
./deploy.sh                # full deploy
./deploy.sh --site-only    # only push frontend changes to S3 (fastest, ~30s)
./deploy.sh --infra-only   # only run CDK (Lambda code + env var changes)
```

## CDK Commands (from `infrastructure/`)
```bash
npm run diff     # preview infrastructure changes
npm run deploy   # deploy all stacks
npm run synth    # generate CloudFormation templates (dry run)
npm run destroy  # tear down all infrastructure
```

---

## Architecture
```
Browser
  └─▶ Route 53 (A record)
        └─▶ CloudFront (HTTPS, WAF)
              ├─▶ /api/*  ──▶ API Gateway ──▶ Lambda (FastAPI)
              │                                    └─▶ SES (contact form)
              └─▶ /*      ──▶ S3 (React SPA)
```
