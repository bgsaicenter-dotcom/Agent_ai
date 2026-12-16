"""User notification delivery service using verified email and mobile number from Auth."""
from __future__ import annotations

from email.message import EmailMessage
import smtplib
import httpx
from app.config.settings import get_settings


def _send_smtp_email(to_email: str, subject: str, body: str) -> tuple[bool, str | None]:
    settings = get_settings()
    if not settings.smtp_host or not to_email:
        return False, "SMTP_HOST not configured or user email missing."
    msg = EmailMessage()
    msg["From"] = settings.smtp_from or settings.smtp_user or "noreply@aether.local"
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.starttls()
            if settings.smtp_user and settings.smtp_password:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
        return True, None
    except Exception as exc:
        return False, str(exc)


async def send_user_notification(
    *,
    email: str | None,
    phone_number: str | None,
    title: str,
    body: str,
    event_type: str = "general",
) -> dict:
    """Deliver notification to user's auth email and mobile number when providers are configured."""
    settings = get_settings()
    email_sent, email_err = (
        _send_smtp_email(email, title, body) if email else (False, "No user email.")
    )

    mobile_sent = False
    mobile_err: str | None = None
    if not phone_number:
        mobile_err = "No mobile number registered on user account."
    elif not settings.n8n_caller_webhook_url:
        mobile_err = "N8N_CALLER_WEBHOOK_URL not configured for mobile delivery."
    else:
        headers = {"Content-Type": "application/json"}
        if settings.n8n_webhook_secret:
            headers["X-Aether-Webhook-Secret"] = settings.n8n_webhook_secret
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    settings.n8n_caller_webhook_url,
                    json={
                        "event": "user_notification",
                        "eventType": event_type,
                        "phoneNumber": phone_number,
                        "email": email,
                        "title": title,
                        "body": body,
                    },
                    headers=headers,
                )
                mobile_sent = resp.is_success
                if not mobile_sent:
                    mobile_err = f"HTTP {resp.status_code}"
        except Exception as exc:
            mobile_err = str(exc)

    return {
        "emailSent": email_sent,
        "emailError": email_err,
        "mobileSent": mobile_sent,
        "mobileError": mobile_err,
    }
