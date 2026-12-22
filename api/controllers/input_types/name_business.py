from pydantic import BaseModel, field_validator

from controllers.input_types.tenant_name import clean_tenant_name


class NameBusiness(BaseModel):
    """The business name asked for right after signing up."""

    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        return clean_tenant_name(v)
