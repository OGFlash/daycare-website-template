import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as apigateway from "aws-cdk-lib/aws-apigatewayv2";
import * as apigatewayIntegrations from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as ses from "aws-cdk-lib/aws-ses";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";
import * as path from "path";
import { ClientConfig } from "../client.config";

interface ApiStackProps extends cdk.StackProps {
  config: ClientConfig;
  distribution: cloudfront.Distribution;
}

export class ApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const { config, distribution } = props;

    // ── IAM Role for Lambda ──────────────────────────────────────────────────
    const lambdaRole = new iam.Role(this, "LambdaRole", {
      assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com"),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          "service-role/AWSLambdaBasicExecutionRole"
        ),
      ],
      inlinePolicies: {
        SesPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              actions: ["ses:SendEmail", "ses:SendRawEmail"],
              resources: ["*"],
            }),
          ],
        }),
      },
    });

    // ── CloudWatch Log Group ─────────────────────────────────────────────────
    const logGroup = new logs.LogGroup(this, "LambdaLogGroup", {
      logGroupName: `/aws/lambda/${config.projectSlug}-backend`,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ── Lambda Function ──────────────────────────────────────────────────────
    const fn = new lambda.Function(this, "BackendFunction", {
      functionName: `${config.projectSlug}-backend`,
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "main.handler",
      code: lambda.Code.fromAsset(
        path.resolve(__dirname, "..", config.lambdaZipPath)
      ),
      memorySize: config.lambdaMemoryMb,
      timeout: cdk.Duration.seconds(config.lambdaTimeoutSec),
      role: lambdaRole,
      logGroup,
      environment: {
        ALLOWED_ORIGINS: config.allowedOrigins.join(","),
        SES_ENABLED: config.sesEnabled ? "true" : "false",
        SES_FROM_EMAIL: config.contactEmailFrom,
        SES_TO_EMAIL: config.contactEmailTo,
      },
    });

    // ── API Gateway HTTP API ─────────────────────────────────────────────────
    const httpApi = new apigateway.HttpApi(this, "HttpApi", {
      apiName: `${config.projectSlug}-api`,
      corsPreflight: {
        allowOrigins: config.allowedOrigins,
        allowMethods: [apigateway.CorsHttpMethod.ANY],
        allowHeaders: ["Content-Type"],
      },
    });

    httpApi.addRoutes({
      path: "/{proxy+}",
      methods: [apigateway.HttpMethod.ANY],
      integration: new apigatewayIntegrations.HttpLambdaIntegration(
        "LambdaIntegration",
        fn
      ),
    });

    // ── CloudFront /api/* Behavior → API Gateway ─────────────────────────────
    const apiOrigin = new origins.HttpOrigin(
      `${httpApi.apiId}.execute-api.${this.region}.amazonaws.com`
    );

    distribution.addBehavior("/api/*", apiOrigin, {
      viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
      cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
      originRequestPolicy:
        cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
    });

    // ── SES Domain Identity (DKIM + verification) ────────────────────────────
    new ses.EmailIdentity(this, "SesIdentity", {
      identity: ses.Identity.domain(config.domain),
    });

    // ── Outputs ──────────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, "ApiEndpoint", { value: httpApi.url ?? "" });
    new cdk.CfnOutput(this, "LambdaFunctionName", {
      value: fn.functionName,
    });
  }
}
