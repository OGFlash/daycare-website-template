"""
Grace Pointe Child Development Center — FastAPI Backend
=======================================================
Handles contact form submissions and serves as the API layer.

Future integrations:
- AWS SES for email delivery (see comments below)
- AWS Parameter Store / Secrets Manager for production config
"""

from __future__ import annotations

import logging
import os
from datetime import date
from typing import Optional

import boto3  # type: ignore[import]  # noqa: F401 — used when SES is enabled
from botocore.exceptions import ClientError  # type: ignore[import]  # noqa: F401
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, validator

load_dotenv()

# ─── Logging ─────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("gracepointe")

# ─── App ─────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Grace Pointe Child Development Center API",
    description="Backend API for the Grace Pointe CDC website.",
    version="1.0.0",
)

# ─── CORS ─────────────────────────────────────────────────────────────────────
# Adjust ALLOWED_ORIGINS in .env for production (e.g. your CloudFront domain).
_raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000")
allowed_origins: list[str] = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# ─── Config ───────────────────────────────────────────────────────────────────
# AWS SES configuration (set these in .env or AWS Parameter Store)
AWS_REGION          = os.getenv("AWS_REGION", "us-east-1")
SES_FROM_EMAIL      = os.getenv("SES_FROM_EMAIL", "")        # e.g. noreply@yourdomain.com
SES_TO_EMAIL        = os.getenv("SES_TO_EMAIL", "gpcdm@indygracepointe.org")
SES_ENABLED         = os.getenv("SES_ENABLED", "false").lower() == "true"

# ─── Models ───────────────────────────────────────────────────────────────────
class ContactRequest(BaseModel):
    name:           str
    email:          EmailStr
    phone:          Optional[str] = None
    child_age:      Optional[str] = None
    desired_start:  Optional[date] = None
    message:        str

    @validator("name")
    def name_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Name is required.")
        if len(v) > 200:
            raise ValueError("Name must be 200 characters or fewer.")
        return v

    @validator("message")
    def message_not_empty(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Message is required.")
        if len(v) > 5000:
            raise ValueError("Message must be 5,000 characters or fewer.")
        return v

    @validator("phone", pre=True, always=True)
    def sanitize_phone(cls, v: Optional[str]) -> Optional[str]:
        if v:
            return v.strip()[:30]
        return v


class ContactResponse(BaseModel):
    success: bool
    message: str


# ─── Helpers ──────────────────────────────────────────────────────────────────
def _send_ses_email(contact: ContactRequest) -> None:
    """
    Send a contact notification email via AWS SES.

    To enable:
    1. Verify SES_FROM_EMAIL and SES_TO_EMAIL in AWS SES (or move out of sandbox).
    2. Set SES_ENABLED=true in your .env or environment variables.
    3. Attach an IAM role/policy with ses:SendEmail permission to your compute resource
       (Lambda, ECS task, EC2 instance).

    IAM policy needed:
    {
      "Effect": "Allow",
      "Action": ["ses:SendEmail", "ses:SendRawEmail"],
      "Resource": "*"
    }
    """
    if not SES_FROM_EMAIL:
        logger.warning("SES_FROM_EMAIL not configured — skipping email send.")
        return

    client = boto3.client("ses", region_name=AWS_REGION)

    subject = f"New Inquiry from Grace Pointe Website – {contact.name}"
    body_text = (
        f"New contact form submission:\n\n"
        f"Name:          {contact.name}\n"
        f"Email:         {contact.email}\n"
        f"Phone:         {contact.phone or 'Not provided'}\n"
        f"Child Age:     {contact.child_age or 'Not provided'}\n"
        f"Desired Start: {contact.desired_start or 'Not provided'}\n\n"
        f"Message:\n{contact.message}\n"
    )

    try:
        client.send_email(
            Source=SES_FROM_EMAIL,
            Destination={"ToAddresses": [SES_TO_EMAIL]},
            Message={
                "Subject": {"Data": subject, "Charset": "UTF-8"},
                "Body":    {"Text": {"Data": body_text, "Charset": "UTF-8"}},
            },
            ReplyToAddresses=[contact.email],
        )
        logger.info(f"SES email sent for contact: {contact.email}")
    except ClientError as exc:
        logger.error(f"SES send failed: {exc.response['Error']['Message']}")
        raise


# ─── Routes ───────────────────────────────────────────────────────────────────

@app.get("/api/health", tags=["system"])
def health_check() -> dict:
    """Health check endpoint for load balancers and monitoring."""
    return {"status": "healthy", "service": "grace-pointe-api"}


@app.post(
    "/api/contact",
    response_model=ContactResponse,
    status_code=status.HTTP_200_OK,
    tags=["contact"],
    summary="Submit a contact/inquiry form",
)
def submit_contact(contact: ContactRequest) -> ContactResponse:
    """
    Accept a contact form submission from the website.

    Currently logs the submission. With SES_ENABLED=true and valid AWS credentials,
    it will also send a notification email to the center.
    """
    logger.info(
        f"Contact form received | name={contact.name!r} email={contact.email!r} "
        f"phone={contact.phone!r} child_age={contact.child_age!r} "
        f"desired_start={contact.desired_start}"
    )

    if SES_ENABLED:
        try:
            _send_ses_email(contact)
        except Exception as exc:
            logger.error(f"Email delivery failed: {exc}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Your message was received but we had trouble sending a notification. Please also call us directly.",
            )
    else:
        logger.info("SES disabled — contact stored in logs only. Enable SES_ENABLED=true for email delivery.")

    return ContactResponse(
        success=True,
        message=(
            "Thank you for reaching out! We'll be in touch shortly to "
            "schedule your personal tour or answer your questions."
        ),
    )


# ─── AWS Lambda handler ───────────────────────────────────────────────────────
from mangum import Mangum  # noqa: E402
handler = Mangum(app, lifespan="off")
