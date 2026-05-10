import * as cdk from "aws-cdk-lib";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as route53targets from "aws-cdk-lib/aws-route53-targets";
import * as wafv2 from "aws-cdk-lib/aws-wafv2";
import { Construct } from "constructs";
import { ClientConfig } from "../client.config";

interface StaticSiteStackProps extends cdk.StackProps {
  config: ClientConfig;
}

export class StaticSiteStack extends cdk.Stack {
  public readonly distribution: cloudfront.Distribution;
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: StaticSiteStackProps) {
    super(scope, id, props);

    const { config } = props;

    // ── Route 53 Hosted Zone ─────────────────────────────────────────────────
    const hostedZone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: config.domain,
    });

    // ── ACM Certificate ──────────────────────────────────────────────────────
    const certificate = new acm.Certificate(this, "Certificate", {
      domainName: config.domain,
      subjectAlternativeNames: config.includeWww ? [`www.${config.domain}`] : [],
      validation: acm.CertificateValidation.fromDns(hostedZone),
    });

    // ── S3 Bucket (private – served via CloudFront OAC) ──────────────────────
    this.bucket = new s3.Bucket(this, "SiteBucket", {
      bucketName: config.domain,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // ── WAF WebACL (optional) ────────────────────────────────────────────────
    let webAclArn: string | undefined;
    if (config.enableWaf) {
      const webAcl = new wafv2.CfnWebACL(this, "WebAcl", {
        scope: "CLOUDFRONT",
        defaultAction: { allow: {} },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${config.projectSlug}-waf`,
          sampledRequestsEnabled: true,
        },
        rules: [
          {
            name: "AWSManagedRulesCommonRuleSet",
            priority: 1,
            overrideAction: { none: {} },
            statement: {
              managedRuleGroupStatement: {
                vendorName: "AWS",
                name: "AWSManagedRulesCommonRuleSet",
              },
            },
            visibilityConfig: {
              cloudWatchMetricsEnabled: true,
              metricName: "CommonRuleSet",
              sampledRequestsEnabled: true,
            },
          },
          {
            name: "AWSManagedRulesKnownBadInputsRuleSet",
            priority: 2,
            overrideAction: { none: {} },
            statement: {
              managedRuleGroupStatement: {
                vendorName: "AWS",
                name: "AWSManagedRulesKnownBadInputsRuleSet",
              },
            },
            visibilityConfig: {
              cloudWatchMetricsEnabled: true,
              metricName: "KnownBadInputs",
              sampledRequestsEnabled: true,
            },
          },
          {
            name: "RateLimit",
            priority: 3,
            action: { block: {} },
            statement: {
              rateBasedStatement: {
                limit: 2000,
                aggregateKeyType: "IP",
              },
            },
            visibilityConfig: {
              cloudWatchMetricsEnabled: true,
              metricName: "RateLimit",
              sampledRequestsEnabled: true,
            },
          },
        ],
      });
      webAclArn = webAcl.attrArn;
    }

    // ── CloudFront Distribution ──────────────────────────────────────────────
    const oac = new cloudfront.S3OriginAccessControl(this, "OAC", {
      signing: cloudfront.Signing.SIGV4_NO_OVERRIDE,
    });

    this.distribution = new cloudfront.Distribution(this, "Distribution", {
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(this.bucket, {
          originAccessControl: oac,
        }),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
      },
      domainNames: config.includeWww
        ? [config.domain, `www.${config.domain}`]
        : [config.domain],
      certificate,
      defaultRootObject: "index.html",
      errorResponses: [
        // SPA fallback — any 404 from S3 returns index.html
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        },
      ],
      webAclId: webAclArn,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
    });

    // Grant CloudFront OAC read access to the bucket
    this.bucket.addToResourcePolicy(
      new cdk.aws_iam.PolicyStatement({
        actions: ["s3:GetObject"],
        resources: [this.bucket.arnForObjects("*")],
        principals: [new cdk.aws_iam.ServicePrincipal("cloudfront.amazonaws.com")],
        conditions: {
          StringEquals: {
            "AWS:SourceArn": `arn:aws:cloudfront::${config.awsAccount}:distribution/${this.distribution.distributionId}`,
          },
        },
      })
    );

    // ── Route 53 DNS Records ─────────────────────────────────────────────────
    const cfTarget = route53.RecordTarget.fromAlias(
      new route53targets.CloudFrontTarget(this.distribution)
    );

    new route53.ARecord(this, "RootARecord", {
      zone: hostedZone,
      target: cfTarget,
    });

    new route53.AaaaRecord(this, "RootAAAARecord", {
      zone: hostedZone,
      target: cfTarget,
    });

    if (config.includeWww) {
      new route53.ARecord(this, "WwwARecord", {
        zone: hostedZone,
        recordName: "www",
        target: cfTarget,
      });
      new route53.AaaaRecord(this, "WwwAAAARecord", {
        zone: hostedZone,
        recordName: "www",
        target: cfTarget,
      });
    }

    // ── Outputs ──────────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, "BucketName", { value: this.bucket.bucketName });
    new cdk.CfnOutput(this, "DistributionId", {
      value: this.distribution.distributionId,
    });
    new cdk.CfnOutput(this, "DistributionDomain", {
      value: this.distribution.distributionDomainName,
    });
    new cdk.CfnOutput(this, "SiteUrl", { value: `https://${config.domain}` });
  }
}
