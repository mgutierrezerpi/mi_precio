"""A new business keeps the campaign tags it signed up with (influencer links)."""

from lib.ctx import auth
from models import Tenant

TAGS = {
    "source": "instagram",
    "medium": "influencer",
    "campaign": "sofi",
    "content": "historia",
}


def _sign_in(client, email, attribution=None):
    body = {"email": email, "code": auth.create_code(email)}
    if attribution is not None:
        body["attribution"] = attribution
    return client.post("/api/v1/auth/tokens", json=body)


def test_signup_stores_the_campaign_and_says_it_is_new(client):
    res = _sign_in(client, "nuevo@cafe.com", TAGS)

    assert res.status_code == 201
    assert res.json()["new_tenant"] is True
    tenant = Tenant.get_by_id(res.json()["tenant"]["id"])
    assert tenant.signup_utm_source == "instagram"
    assert tenant.signup_utm_medium == "influencer"
    assert tenant.signup_utm_campaign == "sofi"
    assert tenant.signup_utm_content == "historia"


def test_a_later_login_never_overwrites_the_first_campaign(client):
    first = _sign_in(client, "vuelve@cafe.com", TAGS)
    again = _sign_in(client, "vuelve@cafe.com", {**TAGS, "campaign": "otra"})

    assert again.status_code == 201
    assert again.json()["new_tenant"] is False
    tenant = Tenant.get_by_id(first.json()["tenant"]["id"])
    assert tenant.signup_utm_campaign == "sofi"


def test_signup_without_tags_leaves_them_empty(client):
    res = _sign_in(client, "directo@cafe.com")

    assert res.status_code == 201
    tenant = Tenant.get_by_id(res.json()["tenant"]["id"])
    assert tenant.signup_utm_source is None
    assert tenant.signup_utm_campaign is None


def test_bad_tags_are_dropped_instead_of_failing_the_login(client):
    res = _sign_in(
        client,
        "raro@cafe.com",
        {"source": "  Instagram ", "medium": 42, "campaign": "", "content": "x" * 300},
    )

    assert res.status_code == 201
    tenant = Tenant.get_by_id(res.json()["tenant"]["id"])
    assert tenant.signup_utm_source == "instagram"
    assert tenant.signup_utm_medium is None
    assert tenant.signup_utm_campaign is None
    assert len(tenant.signup_utm_content) == 100
