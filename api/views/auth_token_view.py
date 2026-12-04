from lib.value_objects import AuthResult
from views.base_view import BaseView
from views.tenant_view import TenantView
from views.user_view import UserView


class AuthTokenView(BaseView):
    token: str
    user: UserView
    tenant: TenantView
    # True only on the sign-in that created the business (a signup).
    new_tenant: bool = False

    @classmethod
    def render(cls, result: AuthResult):
        return cls(
            token=result.token,
            user=UserView.render(result.user, result.role),
            tenant=TenantView.render(result.tenant),
            new_tenant=result.new_tenant,
        )
