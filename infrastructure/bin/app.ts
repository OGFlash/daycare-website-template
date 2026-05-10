#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { clientConfig } from "../client.config";
import { StaticSiteStack } from "../lib/static-site-stack";
import { ApiStack } from "../lib/api-stack";

const app = new cdk.App();

const env = {
  account: clientConfig.awsAccount,
  region: clientConfig.awsRegion,
};

// Stack 1: S3 + CloudFront + WAF + ACM + Route 53
const siteStack = new StaticSiteStack(
  app,
  `${clientConfig.projectSlug}-site`,
  { env, config: clientConfig }
);

// Stack 2: Lambda + API Gateway (depends on CloudFront domain for CORS)
new ApiStack(app, `${clientConfig.projectSlug}-api`, {
  env,
  config: clientConfig,
  distribution: siteStack.distribution,
});
