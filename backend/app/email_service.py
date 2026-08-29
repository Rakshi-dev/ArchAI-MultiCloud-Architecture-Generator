"""
email_service.py — Sends transactional emails via Gmail SMTP (TLS).

Configure in .env:
    MAIL_FROM=your_gmail@gmail.com
    MAIL_PASSWORD=your_app_password   # Gmail App Password (not account password)
"""

import os
import smtplib
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

logger = logging.getLogger("archai")

MAIL_FROM     = os.getenv("MAIL_FROM", "")
MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
SMTP_HOST     = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT     = int(os.getenv("SMTP_PORT", "587"))


def _send(to_email: str, subject: str, html_body: str) -> bool:
    """Send a single email. Returns True on success, False on failure."""
    if not MAIL_FROM or not MAIL_PASSWORD:
        logger.warning("Email credentials not set. Skipping email to %s", to_email)
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = f"ArchAI Team <{MAIL_FROM}>"
    msg["To"]      = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(MAIL_FROM, MAIL_PASSWORD)
            server.sendmail(MAIL_FROM, to_email, msg.as_string())
        logger.info("Welcome email sent to %s", to_email)
        return True
    except Exception as exc:
        logger.error("Failed to send email to %s: %s", to_email, exc)
        return False


def send_welcome_email(user_name: str, user_email: str) -> bool:
    """Send a beautifully styled welcome email to a newly registered user."""
    subject = "Welcome to ArchAI - Your AI-Powered Cloud Architect!"
    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Welcome to ArchAI</title>
</head>
<body style="font-family:Arial,sans-serif; background:#0f0f1a; padding:0; margin:0; color:#e2e8f0;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f1a; padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
               style="background:linear-gradient(135deg,#1a1a2e 0%,#16213e 100%);
                      border-radius:20px; overflow:hidden;
                      border:1px solid rgba(99,102,241,0.3);
                      box-shadow:0 20px 60px rgba(0,0,0,0.5);">

          <!-- HEADER -->
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 50%,#06b6d4 100%);
                       padding:50px 40px; text-align:center;">
              <div style="font-size:48px; margin-bottom:12px;">&#9889;</div>
              <h1 style="color:#ffffff; font-size:32px; font-weight:800;
                         letter-spacing:-0.5px; margin-bottom:8px;">
                Welcome to ArchAI
              </h1>
              <p style="color:rgba(255,255,255,0.85); font-size:16px;">
                Autonomous LLM-Driven Multi-Cloud Architecture Generator
              </p>
            </td>
          </tr>

          <!-- GREETING -->
          <tr>
            <td style="padding:40px 40px 20px;">
              <p style="font-size:22px; font-weight:700; color:#c7d2fe; margin-bottom:12px;">
                Hey {user_name}! &#128075;
              </p>
              <p style="font-size:15px; line-height:1.7; color:#94a3b8;">
                You've just joined the future of cloud architecture design.
                ArchAI uses cutting-edge Large Language Models to automatically
                generate production-ready, multi-cloud system designs in seconds.
              </p>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr>
            <td style="padding:0 40px;">
              <hr style="border:none; border-top:1px solid rgba(99,102,241,0.2); margin:10px 0;" />
            </td>
          </tr>

          <!-- FEATURES -->
          <tr>
            <td style="padding:30px 40px 10px;">
              <h2 style="font-size:16px; font-weight:700; color:#818cf8; margin-bottom:20px;
                         text-transform:uppercase; letter-spacing:1px;">
                &#10024; What ArchAI Can Do For You
              </h2>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td width="48" style="vertical-align:top; padding-top:4px;">
                    <div style="width:40px; height:40px; border-radius:10px;
                                background:rgba(79,70,229,0.2);
                                text-align:center; line-height:40px; font-size:20px;">&#127959;&#65039;</div>
                  </td>
                  <td style="padding-left:16px;">
                    <p style="font-weight:700; color:#e2e8f0; font-size:15px; margin-bottom:4px;">
                      AI Architecture Generation
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.6;">
                      Describe your project in plain English and get a complete multi-cloud
                      architecture with services, APIs, and data flows instantly.
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td width="48" style="vertical-align:top; padding-top:4px;">
                    <div style="width:40px; height:40px; border-radius:10px;
                                background:rgba(6,182,212,0.2);
                                text-align:center; line-height:40px; font-size:20px;">&#9925;&#65039;</div>
                  </td>
                  <td style="padding-left:16px;">
                    <p style="font-weight:700; color:#e2e8f0; font-size:15px; margin-bottom:4px;">
                      Multi-Cloud Support (AWS, GCP, Azure)
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.6;">
                      Generate architectures across all major cloud providers with
                      Terraform-ready infrastructure blueprints.
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td width="48" style="vertical-align:top; padding-top:4px;">
                    <div style="width:40px; height:40px; border-radius:10px;
                                background:rgba(124,58,237,0.2);
                                text-align:center; line-height:40px; font-size:20px;">&#128176;</div>
                  </td>
                  <td style="padding-left:16px;">
                    <p style="font-weight:700; color:#e2e8f0; font-size:15px; margin-bottom:4px;">
                      Real-Time Cost Estimation
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.6;">
                      Instant monthly and yearly cost breakdowns for your architecture
                      before committing to any cloud spend.
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td width="48" style="vertical-align:top; padding-top:4px;">
                    <div style="width:40px; height:40px; border-radius:10px;
                                background:rgba(16,185,129,0.2);
                                text-align:center; line-height:40px; font-size:20px;">&#128202;</div>
                  </td>
                  <td style="padding-left:16px;">
                    <p style="font-weight:700; color:#e2e8f0; font-size:15px; margin-bottom:4px;">
                      Auto-Generated Reports and Diagrams
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.6;">
                      Download professional PDF architecture reports and visual system
                      diagrams ready to share with your team.
                    </p>
                  </td>
                </tr>
              </table>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
                <tr>
                  <td width="48" style="vertical-align:top; padding-top:4px;">
                    <div style="width:40px; height:40px; border-radius:10px;
                                background:rgba(245,158,11,0.2);
                                text-align:center; line-height:40px; font-size:20px;">&#128274;</div>
                  </td>
                  <td style="padding-left:16px;">
                    <p style="font-weight:700; color:#e2e8f0; font-size:15px; margin-bottom:4px;">
                      Security and Compliance Ready
                    </p>
                    <p style="color:#64748b; font-size:13px; line-height:1.6;">
                      Built-in compliance for HIPAA, SOC 2, GDPR and security best
                      practices baked into every generated design.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- DIVIDER -->
          <tr>
            <td style="padding:20px 40px 0;">
              <hr style="border:none; border-top:1px solid rgba(99,102,241,0.2);" />
            </td>
          </tr>

          <!-- GET STARTED -->
          <tr>
            <td style="padding:30px 40px;">
              <h2 style="font-size:16px; font-weight:700; color:#818cf8; margin-bottom:16px;
                         text-transform:uppercase; letter-spacing:1px;">
                &#128640; Get Started in 3 Steps
              </h2>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:rgba(79,70,229,0.1); border-radius:10px;
                             border:1px solid rgba(99,102,241,0.2);
                             padding:14px 18px;">
                    <p style="color:#c7d2fe; font-size:14px; font-weight:600; margin:0;">
                      1. Create a new project and describe your app
                    </p>
                  </td>
                </tr>
                <tr><td style="height:8px;"></td></tr>
                <tr>
                  <td style="background:rgba(6,182,212,0.1); border-radius:10px;
                             border:1px solid rgba(6,182,212,0.2);
                             padding:14px 18px;">
                    <p style="color:#67e8f9; font-size:14px; font-weight:600; margin:0;">
                      2. Let ArchAI generate your full cloud architecture
                    </p>
                  </td>
                </tr>
                <tr><td style="height:8px;"></td></tr>
                <tr>
                  <td style="background:rgba(124,58,237,0.1); border-radius:10px;
                             border:1px solid rgba(124,58,237,0.2);
                             padding:14px 18px;">
                    <p style="color:#c4b5fd; font-size:14px; font-weight:600; margin:0;">
                      3. Export your diagram, Terraform config and PDF report
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td align="center" style="padding:0 40px 40px;">
              <a href="http://localhost:5173"
                 style="display:inline-block;
                        background:linear-gradient(135deg,#4f46e5,#7c3aed);
                        color:#ffffff; text-decoration:none; font-weight:700; font-size:16px;
                        padding:16px 48px; border-radius:12px;
                        box-shadow:0 8px 30px rgba(79,70,229,0.4);">
                Launch ArchAI Dashboard &#8594;
              </a>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:rgba(0,0,0,0.3); padding:24px 40px; text-align:center;
                       border-top:1px solid rgba(99,102,241,0.15);">
              <p style="color:#475569; font-size:12px; line-height:1.6; margin:0;">
                You received this email because you registered at ArchAI.<br/>
                &copy; 2025 ArchAI &mdash; Autonomous LLM-Driven Multi-Cloud Architecture Generator<br/>
                Built with &#10084;&#65039; using FastAPI &middot; React &middot; Groq LLM
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""
    return _send(user_email, subject, html_body)
