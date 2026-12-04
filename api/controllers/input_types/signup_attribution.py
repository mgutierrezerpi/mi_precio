"""The campaign tags a new signup arrived with (utm_* from the landing URL)."""

from typing import Annotated

from pydantic import BaseModel, BeforeValidator


def _clean_tag(value: object) -> str | None:
    """Trim, lowercase and cap a tag; anything empty or not text becomes None.

    The tags come straight from a URL anyone can type, so a bad one must never
    make the sign-in fail: it is simply not stored.
    """
    if not isinstance(value, str):
        return None
    cleaned = value.strip().lower()[:100]
    return cleaned or None


Tag = Annotated[str | None, BeforeValidator(_clean_tag)]


class SignupAttribution(BaseModel):
    source: Tag = None
    medium: Tag = None
    campaign: Tag = None
    content: Tag = None

    def tenant_fields(self) -> dict[str, str | None]:
        return {
            "signup_utm_source": self.source,
            "signup_utm_medium": self.medium,
            "signup_utm_campaign": self.campaign,
            "signup_utm_content": self.content,
        }
