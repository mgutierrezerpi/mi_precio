"""Auth context - authentication business logic."""

import logging
from datetime import UTC, datetime, timedelta

from config import settings
from infra.mailer import MailerError, mailer
from lib import encode_token, generate_verification_code
from lib.ctx.identity_context import get_or_create_user, membership
from lib.value_objects import AuthResult
from models import AuthCode

logger = logging.getLogger(__name__)


def _utc_now() -> datetime:
    """UTC clock compatible with the API's legacy naive database columns."""
    return datetime.now(UTC).replace(tzinfo=None)


def create_code(email: str) -> str:
    """Generate and store a one-time verification code for the email."""
    email = email.lower()
    AuthCode.delete().where(AuthCode.email == email).execute()
    code = generate_verification_code()
    AuthCode.create(
        email=email,
        code=code,
        expires_at=_utc_now() + timedelta(minutes=10),
    )
    return code


def send_code(email: str, language: str = "es") -> str:
    """Generate, store, and email a verification code."""
    email = email.lower()
    code = create_code(email)

    if settings.debug:
        logger.warning(f"[AUTH] Local login code for {email}: {code}")
        return code

    try:
        mailer.send(
            to=email,
            subject=("Your PricePanel verification code" if language == "en" else "Tu código de verificación de Mi Precio"),
            body=(
                f"Your verification code is: {code}\n\nThis code expires in 10 minutes."
                if language == "en"
                else f"Tu código de verificación es: {code}\n\nEste código vence en 10 minutos."
            ),
        )
    except MailerError as e:
        raise RuntimeError(f"Failed to send code to {email}") from e

    if settings.log_auth_codes:
        logger.info(f"[AUTH] Code for {email}: {code}")

    return code


def invalidate_codes(email: str) -> int:
    """Drop every pending code for an email (after too many wrong tries)."""
    return AuthCode.delete().where(AuthCode.email == email.lower()).execute()


def prune_expired_codes(now: datetime | None = None) -> int:
    """Delete expired auth codes. Used by the in-machine maintenance worker."""
    cutoff = now or _utc_now()
    return AuthCode.delete().where(AuthCode.expires_at <= cutoff).execute()


def verify_code(email: str, code: str) -> bool:
    """Verify and consume an auth code."""
    auth_code = AuthCode.get_or_none(
        (AuthCode.email == email.lower())
        & (AuthCode.code == code)
        & ~AuthCode.used
        & (AuthCode.expires_at > _utc_now())
    )
    if auth_code:
        auth_code.used = True
        auth_code.save()
    return bool(auth_code)


def authenticate(
    email: str,
    code: str,
    language: str = "es",
    attribution: dict[str, str | None] | None = None,
) -> AuthResult | None:
    """Verify code and return auth token with user info."""
    if not verify_code(email, code):
        return None

    result = get_or_create_user(email, language, attribution)
    user = result.user
    tenant = user.tenant

    # Track sign-in so the team screen can show who's active.
    user.last_seen_at = _utc_now()
    user.save()

    # The role in the signed-in business is the membership's; `User.role` is a
    # legacy mirror that older data may still have out of sync.
    member = membership(user.id, tenant.id)
    role = member.role if member else user.role

    token = encode_token(
        str(user.id),
        user.email,
        tenant.id,
        role,
        bool(getattr(user, "is_super_admin", False)),
    )

    # Only a brand-new business counts as a signup; joining by invitation
    # also creates a user but not a business.
    new_tenant = result.created and role == "owner"
    return AuthResult(token, user, tenant, role, new_tenant)
