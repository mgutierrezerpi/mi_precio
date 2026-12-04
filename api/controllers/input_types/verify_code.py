from pydantic import BaseModel

from controllers.input_types.login_email import LoginEmail
from controllers.input_types.signup_attribution import SignupAttribution


class VerifyCode(BaseModel):
    email: LoginEmail
    code: str
    # Only used when this sign-in creates a brand-new business.
    attribution: SignupAttribution | None = None
