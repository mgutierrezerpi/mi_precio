"""Identity context - interface for tenant and user operations."""

import re
import unicodedata
from datetime import timedelta

from lib.value_objects import UserResult
from models import Invitation, Tenant, TenantMembership, User
from models.base import utc_now
from models.price_list import PriceList


def _trial_fields() -> dict:
    started_at = utc_now()
    return {
        "plan_gate": True,
        "trial_started_at": started_at,
        "trial_ends_at": started_at + timedelta(days=14),
    }


def _new_business_fields(owner: User | None) -> dict:
    """The trial is one per owner: only the first business that claims it gets it.

    Without a trial the business is still gated, so it opens on the plan screen.
    The conditional update lets a double submit claim the trial only once."""
    if owner is None:
        return _trial_fields()
    fields = _trial_fields()
    claimed = (
        User.update(trial_used_at=fields["trial_started_at"])
        .where((User.id == owner.id) & User.trial_used_at.is_null(True))
        .execute()
    )
    return fields if claimed else {"plan_gate": True}


def list_tenants(user_id: str | None = None) -> list[Tenant]:
    if not user_id:
        return list(Tenant.select())
    user = User.get_or_none(User.id == user_id)
    if not user:
        return []
    tenant_ids = TenantMembership.select(TenantMembership.tenant).where(
        TenantMembership.user == user_id
    )
    return list(
        Tenant.select().where(Tenant.id.in_(tenant_ids)).order_by(Tenant.name.asc())
    )


def get_tenant(tenant_id: str) -> Tenant | None:
    return Tenant.get_or_none(Tenant.id == tenant_id)


def create_tenant(
    name: str, subdomain: str | None = None, owner_user_id: str | None = None
) -> Tenant | None:
    name = name.strip()
    if not name:
        return None
    subdomain = (subdomain or name).lower().strip()
    subdomain = "-".join(part for part in subdomain.replace("_", "-").split() if part)[
        :63
    ]
    if not subdomain:
        return None
    if Tenant.select().where(Tenant.subdomain == subdomain).exists():
        return None
    # Additional businesses follow the same paid onboarding as new signups.
    # Existing tenants retain their persisted gate state.
    user = User.get_or_none(User.id == owner_user_id) if owner_user_id else None
    with Tenant._meta.database.atomic():
        tenant = Tenant.create(
            name=name, subdomain=subdomain, **_new_business_fields(user)
        )
        if user:
            TenantMembership.create(user=user, tenant=tenant, role="owner")
    return tenant


def membership(user_id: str, tenant_id: str) -> TenantMembership | None:
    return TenantMembership.get_or_none(
        (TenantMembership.user == user_id) & (TenantMembership.tenant == tenant_id)
    )


def update_tenant(tenant_id: str, **updates) -> Tenant | None:
    tenant = get_tenant(tenant_id)
    if not tenant:
        return None

    # Check subdomain uniqueness if being updated
    new_subdomain = updates.get("subdomain")
    if new_subdomain and new_subdomain != tenant.subdomain:
        existing = (
            Tenant.select()
            .where((Tenant.subdomain == new_subdomain) & (Tenant.id != tenant_id))
            .exists()
        )
        if existing:
            raise ValueError("Subdomain already in use")

    # These have NOT NULL / defaults — never blank them out. Other (nullable)
    # fields may be set to None to clear them (e.g. removing a logo).
    protected = {"name", "subdomain", "currency", "language", "timezone"}
    for key, value in updates.items():
        if value is None and key in protected:
            continue
        setattr(tenant, key, value)
    tenant.save()
    return tenant


def _unique_subdomain(base: str, tenant_id: str | None = None) -> str:
    """`base`, or `base-1`, `base-2`… until no other business uses it."""
    subdomain = base[:63]
    counter = 1
    taken = Tenant.select().where(Tenant.subdomain == subdomain)
    while (taken.where(Tenant.id != tenant_id) if tenant_id else taken).exists():
        subdomain = f"{base}-{counter}"[:63]
        counter += 1
        taken = Tenant.select().where(Tenant.subdomain == subdomain)
    return subdomain


def _subdomain_from_name(name: str) -> str:
    """«Café Aurora» → `cafe-aurora`; empty when nothing usable is left."""
    ascii_name = (
        unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    )
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")


def name_business(tenant_id: str, name: str) -> Tenant | None:
    """The name the owner gives a business right after signing up.

    Signup can only guess it from the email (`yegavi8885@…` → «Yegavi8885»),
    and the public page greets visitors with it. The link (`/p/<subdomain>`)
    follows the new name while nothing has been shared yet: once a list exists
    its QR or link may be out there, so the address stays put."""
    tenant = get_tenant(tenant_id)
    if not tenant:
        return None
    tenant.name = name
    if not PriceList.select().where(PriceList.tenant == tenant.id).exists():
        base = _subdomain_from_name(name)
        if len(base) >= 3 and base != tenant.subdomain:
            tenant.subdomain = _unique_subdomain(base, tenant.id)
    tenant.save()
    return tenant


def find_tenant_by_subdomain(subdomain: str) -> Tenant | None:
    return Tenant.get_or_none(Tenant.subdomain == subdomain.lower())


def delete_tenant(tenant_id: str) -> bool:
    """Permanently delete a tenant and everything under it (lists, products,
    customers, orders, page views, etc.) via cascading FK deletes.

    `User.tenant` cascades too, so anyone whose *primary* business was this one
    went with it — along with their memberships in every other business they
    belong to or own. Those people are moved to another business of theirs
    first; only the ones who belonged here alone are deleted.
    """
    tenant = Tenant.get_or_none(Tenant.id == tenant_id)
    if not tenant:
        return False
    with Tenant._meta.database.atomic():
        _rehome_users_of(tenant_id)
        tenant.delete_instance(recursive=True)
    return True


def _rehome_users_of(tenant_id: str) -> None:
    for user in User.select().where(User.tenant == tenant_id):
        other = (
            TenantMembership.select()
            .where(
                (TenantMembership.user == user.id)
                & (TenantMembership.tenant != tenant_id)
            )
            .order_by(TenantMembership.created_at)
            .first()
        )
        if other:
            user.tenant = other.tenant_id
            user.role = other.role
            user.save()


def get_or_create_user(
    email: str,
    language: str = "es",
    attribution: dict[str, str | None] | None = None,
) -> UserResult:
    email = email.lower()
    user = User.get_or_none(User.email == email)
    if user:
        invite = Invitation.get_or_none(
            (Invitation.email == email) & (Invitation.status == "pending")
        )
        if invite:
            TenantMembership.get_or_create(
                user=user, tenant=invite.tenant, defaults={"role": invite.role}
            )
            invite.status = "accepted"
            invite.save()
        return UserResult(user, False)

    # If someone invited this email, join their team instead of creating a new tenant.
    invite = Invitation.get_or_none(
        (Invitation.email == email) & (Invitation.status == "pending")
    )
    if invite:
        user = User.create(
            email=email,
            tenant=invite.tenant,
            name=email.split("@")[0].title(),
            role=invite.role,
        )
        TenantMembership.create(user=user, tenant=invite.tenant, role=invite.role)
        invite.status = "accepted"
        invite.save()
        return UserResult(user, True)

    name = email.split("@")[0].title()
    subdomain = _unique_subdomain(email.split("@")[0].lower().replace(".", "-"))

    # Brand-new signup starts a cardless Pro trial. Once it expires the plan
    # gate sends the owner to checkout without deleting any tenant data.
    tenant = Tenant.create(
        name=name,
        subdomain=subdomain,
        language="en" if language == "en" else "es",
        **_trial_fields(),
        **(attribution or {}),
    )
    # First user of a brand-new tenant owns it.
    user = User.create(
        email=email,
        tenant=tenant,
        name=name,
        role="owner",
        trial_used_at=tenant.trial_started_at,
    )
    TenantMembership.create(user=user, tenant=tenant, role="owner")
    return UserResult(user, True)
