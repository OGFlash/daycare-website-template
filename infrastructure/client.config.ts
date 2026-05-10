/**
 * CLIENT CONFIGURATION
 * ─────────────────────────────────────────────────────────────────────────────
 * This is the ONLY infrastructure file you need to edit for a new client site.
 * Fill in every field, then run: ./deploy.sh
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const clientConfig = {
  // ── Project ────────────────────────────────────────────────────────────────
  /** Unique slug used for AWS resource names (lowercase, hyphens only) */
  projectSlug: "your-client-name",                  // ← CHANGE THIS

  /** AWS profile name from ~/.aws/credentials */
  awsProfile: "your-aws-profile",                   // ← CHANGE THIS

  /** AWS account ID (12-digit number) */
  awsAccount: "123456789012",                        // ← CHANGE THIS

  /** AWS region — must be us-east-1 for CloudFront + ACM */
  awsRegion: "us-east-1",

  // ── Domain ─────────────────────────────────────────────────────────────────
  /** Root domain — must already have a hosted zone in Route 53 */
  domain: "yourclientdomain.com",                   // ← CHANGE THIS

  /** Include www subdomain */
  includeWww: true,

  // ── Email ──────────────────────────────────────────────────────────────────
  /** Address contact form submissions are sent TO */
  contactEmailTo: "owner@yourclientdomain.com",     // ← CHANGE THIS

  /** From address — must be on the verified domain */
  contactEmailFrom: "noreply@yourclientdomain.com", // ← CHANGE THIS

  /**
   * Set to true once SES production access is approved.
   * While false, emails only go to SES-verified addresses (sandbox mode).
   */
  sesEnabled: false,

  // ── CORS ───────────────────────────────────────────────────────────────────
  allowedOrigins: [
    "https://yourclientdomain.com",                 // ← CHANGE THIS
    "https://www.yourclientdomain.com",             // ← CHANGE THIS
  ],

  // ── WAF ────────────────────────────────────────────────────────────────────
  /** Attach WAF to CloudFront (+$5/mo). Recommended for sites with forms. */
  enableWaf: true,

  // ── Lambda ─────────────────────────────────────────────────────────────────
  lambdaMemoryMb:  512,
  lambdaTimeoutSec: 30,

  /** Path to pre-built lambda.zip (relative to infrastructure/) */
  lambdaZipPath: "../backend/lambda.zip",
};

export type ClientConfig = typeof clientConfig;
