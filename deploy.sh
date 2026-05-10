#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# deploy.sh — Full deployment for a static-site + Lambda client project
#
# Usage:
#   ./deploy.sh              # deploy everything
#   ./deploy.sh --infra-only # only run CDK (skip frontend/backend build)
#   ./deploy.sh --site-only  # only push frontend to S3 + invalidate CloudFront
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

INFRA_ONLY=false
SITE_ONLY=false
for arg in "$@"; do
  [[ "$arg" == "--infra-only" ]] && INFRA_ONLY=true
  [[ "$arg" == "--site-only" ]]  && SITE_ONLY=true
done

# ── Read config values from client.config.ts ─────────────────────────────────
CONFIG_JS=$(node -e "
const ts = require('typescript');
const fs  = require('fs');
const src = fs.readFileSync('infrastructure/client.config.ts', 'utf8');
const js  = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const tmp = '/tmp/_client_config.js';
fs.writeFileSync(tmp, js);
const { clientConfig } = require(tmp);
console.log(JSON.stringify(clientConfig));
")

AWS_PROFILE=$(echo "$CONFIG_JS" | node -e "const c=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); process.stdout.write(c.awsProfile)")
AWS_REGION=$(echo  "$CONFIG_JS" | node -e "const c=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); process.stdout.write(c.awsRegion)")
DOMAIN=$(echo      "$CONFIG_JS" | node -e "const c=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); process.stdout.write(c.domain)")
PROJECT=$(echo     "$CONFIG_JS" | node -e "const c=JSON.parse(require('fs').readFileSync('/dev/stdin','utf8')); process.stdout.write(c.projectSlug)")

echo ""
echo "══════════════════════════════════════════════════"
echo "  Deploying: $DOMAIN ($PROJECT)"
echo "  Profile:   $AWS_PROFILE | Region: $AWS_REGION"
echo "══════════════════════════════════════════════════"
echo ""

# ── Step 1: Package Lambda ────────────────────────────────────────────────────
if [[ "$SITE_ONLY" == false ]]; then
  echo "▶ [1/4] Packaging Lambda..."
  cd backend
  rm -rf lambda_package lambda.zip
  pip install -r requirements.txt -t lambda_package --quiet
  cp main.py lambda_package/
  cd lambda_package
  zip -r ../lambda.zip . -x "*.pyc" -x "__pycache__/*" > /dev/null
  cd ../..
  echo "    ✓ lambda.zip ready ($(du -sh backend/lambda.zip | cut -f1))"
fi

# ── Step 2: Build Frontend ────────────────────────────────────────────────────
if [[ "$SITE_ONLY" == false && "$INFRA_ONLY" == false ]]; then
  echo "▶ [2/4] Building frontend..."
  cd frontend
  npm ci --silent
  npm run build --silent
  cd ..
  echo "    ✓ frontend/dist ready"
fi

# ── Step 3: CDK Deploy ───────────────────────────────────────────────────────
if [[ "$SITE_ONLY" == false ]]; then
  echo "▶ [3/4] Running CDK deploy..."
  cd infrastructure
  npm run deploy 2>&1 | grep -E "✅|❌|CREATE|UPDATE|DELETE|Error|error" || true
  cd ..
  echo "    ✓ Infrastructure up to date"
fi

# ── Step 4: Sync frontend to S3 + Invalidate CloudFront ──────────────────────
if [[ "$INFRA_ONLY" == false ]]; then
  echo "▶ [4/4] Syncing frontend to S3..."

  AWS_PAGER="" aws s3 sync frontend/dist/ s3://$DOMAIN/ \
    --delete \
    --cache-control "public,max-age=31536000,immutable" \
    --exclude "index.html" \
    --profile "$AWS_PROFILE" --region "$AWS_REGION"

  AWS_PAGER="" aws s3 cp frontend/dist/index.html s3://$DOMAIN/index.html \
    --cache-control "no-cache,no-store,must-revalidate" \
    --content-type "text/html" \
    --profile "$AWS_PROFILE" --region "$AWS_REGION"

  echo "    ✓ S3 sync complete"

  # Get CloudFront distribution ID
  DIST_ID=$(AWS_PAGER="" aws cloudformation describe-stacks \
    --stack-name "${PROJECT}-site" \
    --query "Stacks[0].Outputs[?OutputKey=='DistributionId'].OutputValue" \
    --output text \
    --profile "$AWS_PROFILE" --region "$AWS_REGION" 2>/dev/null || echo "")

  if [[ -n "$DIST_ID" ]]; then
    AWS_PAGER="" aws cloudfront create-invalidation \
      --distribution-id "$DIST_ID" \
      --paths "/*" \
      --profile "$AWS_PROFILE" > /dev/null
    echo "    ✓ CloudFront invalidation triggered ($DIST_ID)"
  else
    echo "    ⚠ Could not find distribution ID in CloudFormation — invalidate manually"
  fi
fi

echo ""
echo "══════════════════════════════════════════════════"
echo "  ✅  Done! Site live at https://$DOMAIN"
echo "══════════════════════════════════════════════════"
echo ""
