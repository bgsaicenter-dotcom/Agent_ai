"""Credential redaction and server-side security utilities."""


def redact_sensitive_value(value: str) -> str:
    if len(value) <= 6:
        return "***"
    return f"{value[:2]}***{value[-2:]}"
