# Daycare Website Template

A production-ready template for spinning up a full **daycare / childcare website** in minutes.

**Stack:** React 18 + Vite + TypeScript + Tailwind CSS | FastAPI + Lambda | AWS CDK (S3, CloudFront, API Gateway, SES, Route 53, WAF)

**Cost:** ~$0.50–7.50/month on AWS

---

## Quickstart (New Client)

### Step 1 — Clone & reset git
```bash
git clone https://github.com/OGFlash/daycare-website-template.git my-client-site
cd my-client-site
rm -rf .git && git init
```

### Step 2 — Edit site content
Open **`frontend/src/content/siteContent.ts`** and replace every value marked `← CHANGE THIS`.

This covers:
- Business name, tagline, phone, email, address, hours
- Hero headline, programs, about text, enrollment steps
- Gallery images (see instructions in that file)

### Step 3 — Edit infrastructure config
Open **`infrastructure/client.config.ts`** and fill in:
- `projectSlug` — short name for AWS resources (e.g. `"acme-daycare"`)
- `awsProfile` — your AWS CLI profile name
- `awsAccount` — AWS account ID
- `domain` — client domain (must have a Route 53 hosted zone)
- `contactEmailTo` — where contact form emails are sent

### Step 4 — Add photos
Drop client photos (JPG/PNG) into `frontend/public/images/`, then update the `GALLERY.images` array in `siteContent.ts`:
```ts
{ src: '/images/your-photo.jpg', alt: 'Description of photo' },
```

### Step 5 — AWS setup (one-time per account)
```bash
aws configure --profile your-aws-profile   # enter Access Key, Secret, region us-east-1

cd infrastructure
npm install
npx cdk bootstrap --profile your-aws-profile
cd ..
```

### Step 6 — Deploy
```bash
./deploy.sh
```

Site will be live at `https://yourclientdomain.com` in ~10 minutes.

---

## Email Setup (Contact Form)

SES starts in **sandbox mode** — emails only send to verified addresses.

1. After CDK deploys, go to [SES Console → Verified Identities](https://us-east-1.console.aws.amazon.com/ses/home#/verified-identities) and verify the client email address
2. Submit a **production access request** in the SES console (takes ~24 hours)
3. Once approved, set `sesEnabled: true` in `infrastructure/client.config.ts` and run:
```bash
./deploy.sh --infra-only
```

---

## Partial Deploys

```bash
./deploy.sh                # full deploy (Lambda + CDK + frontend)
./deploy.sh --site-only    # content/image changes only → S3 sync (~30 seconds)
./deploy.sh --infra-only   # Lambda code or env var changes only
```

---

## Architecture

```
Browser
  └─▶ Route 53 (A record)
        └─▶ CloudFront (HTTPS + WAF)
              ├─▶ /api/*  ──▶ API Gateway ──▶ Lambda (FastAPI + Mangum)
              │                                    └─▶ SES (contact form email)
              └─▶ /*      ──▶ S3 (React SPA, static files)
```

---

## Cost Breakdown

| Service | Cost/mo |
|---|---|
| Route 53 | $0.50 |
| S3 + CloudFront | $0–2 |
| Lambda + API Gateway | ~$0 (free tier) |
| SES | $0 (free up to 62K emails/mo) |
| WAF (optional) | $5 |
| **Total** | **~$0.50–7.50** |

---

## Customizing the Theme

Colors and fonts are in `frontend/tailwind.config.ts`:

```ts
colors: {
  'brand-navy': '#1E3A5F',   // ← primary dark color
  'brand-blue': '#2E6DA4',   // ← accent blue
  'brand-gold': '#E8A020',   // ← highlight color
}
```

---

## What's Included

- **7 pages:** Home, About, Programs, Gallery, Enrollment, Contact (+ 404)
- **Contact form** with email delivery via AWS SES
- **Photo gallery** with lightbox
- **Mobile responsive** navigation
- **SEO meta tags**
- **HTTPS + WAF** out of the box
- **CDK infrastructure** — reproducible, version-controlled AWS setup
- **One-command deploy** script
