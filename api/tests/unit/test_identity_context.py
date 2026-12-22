"""Tests for identity context."""

from datetime import timedelta

from lib.ctx import identity
from models.base import utc_now


def test_create_tenant(db):
    before = utc_now()
    tenant = identity.create_tenant("Test Store", "test-store")

    assert tenant is not None
    assert tenant.name == "Test Store"
    assert tenant.subdomain == "test-store"
    assert tenant.plan_gate is True
    assert tenant.trial_started_at >= before
    assert tenant.trial_ends_at == tenant.trial_started_at + timedelta(days=14)


def test_create_tenant_lowercases_subdomain(db):
    tenant = identity.create_tenant("Test Store", "TEST-STORE")

    assert tenant.subdomain == "test-store"


def test_create_tenant_duplicate_subdomain_returns_none(db):
    identity.create_tenant("Store 1", "same-subdomain")
    tenant2 = identity.create_tenant("Store 2", "same-subdomain")

    assert tenant2 is None


def test_get_tenant(db):
    created = identity.create_tenant("Test Store", "test-store")
    found = identity.get_tenant(created.id)

    assert found is not None
    assert found.id == created.id


def test_get_tenant_not_found(db):
    found = identity.get_tenant("nonexistent")

    assert found is None


def test_list_tenants(db):
    identity.create_tenant("Store 1", "store-1")
    identity.create_tenant("Store 2", "store-2")

    tenants = identity.list_tenants()

    assert len(tenants) == 2


def test_find_tenant_by_subdomain(db):
    created = identity.create_tenant("Test Store", "test-store")
    found = identity.find_tenant_by_subdomain("test-store")

    assert found is not None
    assert found.id == created.id


def test_find_tenant_by_subdomain_case_insensitive(db):
    created = identity.create_tenant("Test Store", "test-store")
    found = identity.find_tenant_by_subdomain("TEST-STORE")

    assert found is not None
    assert found.id == created.id


def test_find_tenant_by_subdomain_not_found(db):
    found = identity.find_tenant_by_subdomain("nonexistent")

    assert found is None


def test_get_or_create_user_creates_new(db):
    result = identity.get_or_create_user("john@example.com")

    assert result.created is True
    assert result.user.email == "john@example.com"
    assert result.user.tenant is not None
    assert result.user.tenant.subdomain == "john"
    assert result.user.tenant.trial_ends_at is not None


def test_get_or_create_user_returns_existing(db):
    result1 = identity.get_or_create_user("john@example.com")
    result2 = identity.get_or_create_user("john@example.com")

    assert result1.created is True
    assert result2.created is False
    assert result1.user.id == result2.user.id


def test_get_or_create_user_handles_duplicate_subdomain(db):
    identity.create_tenant("Existing", "john")
    result = identity.get_or_create_user("john@example.com")

    assert result.user.tenant.subdomain == "john-1"


def test_name_business_renames_and_moves_link(db):
    tenant = identity.create_tenant("Yegavi8885", "yegavi8885")

    named = identity.name_business(tenant.id, "Café Aurora")

    assert named.name == "Café Aurora"
    assert named.subdomain == "cafe-aurora"


def test_name_business_skips_a_taken_link(db):
    identity.create_tenant("Café Aurora", "cafe-aurora")
    tenant = identity.create_tenant("Juan", "juan")

    named = identity.name_business(tenant.id, "Café Aurora")

    assert named.subdomain == "cafe-aurora-1"


def test_name_business_keeps_link_once_a_list_exists(db):
    from models import PriceList

    tenant = identity.create_tenant("Juan", "juan")
    PriceList.create(tenant=tenant, name="Lista")

    named = identity.name_business(tenant.id, "Café Aurora")

    assert named.name == "Café Aurora"
    assert named.subdomain == "juan"


def test_name_business_keeps_link_when_name_has_no_letters(db):
    tenant = identity.create_tenant("Juan", "juan")

    named = identity.name_business(tenant.id, "¡¡")

    assert named.name == "¡¡"
    assert named.subdomain == "juan"
