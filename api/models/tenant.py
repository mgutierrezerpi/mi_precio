from peewee import BooleanField, CharField, DateTimeField, IntegerField, TextField

from models.base import BaseModel


class Tenant(BaseModel):
    name = CharField(max_length=255)
    subdomain = CharField(max_length=63, unique=True, index=True)
    currency = CharField(max_length=3, default="UYU")

    # Subscription plan: free | micro | plus | pro (limits enforced in plans_context).
    plan = CharField(max_length=16, default="free")

    # Signups from the paid-onboarding era must pick a plan before using the CRM
    # (see plans_context.plan_required). Defaults to False so tenants created
    # before the gate existed keep their access untouched.
    plan_gate = BooleanField(default=False)
    # One-time, application-managed trial. Lemon Squeezy is only involved when
    # the owner chooses to subscribe, so no payment method is needed here.
    trial_started_at = DateTimeField(null=True)
    trial_ends_at = DateTimeField(null=True)
    trial_ending_notified_at = DateTimeField(null=True)
    trial_expired_notified_at = DateTimeField(null=True)

    # Billing provider state. Lemon Squeezy is the first provider, but these
    # columns stay generic enough for manual fallback and future migration.
    billing_provider = CharField(max_length=32, null=True)
    billing_customer_id = CharField(max_length=64, null=True)
    billing_subscription_id = CharField(max_length=64, null=True)
    billing_variant_id = CharField(max_length=64, null=True)
    billing_status = CharField(max_length=32, null=True)
    billing_renews_at = DateTimeField(null=True)
    billing_ends_at = DateTimeField(null=True)
    billing_trial_ends_at = DateTimeField(null=True)
    billing_portal_url = TextField(null=True)
    billing_update_payment_url = TextField(null=True)
    billing_card_brand = CharField(max_length=32, null=True)
    billing_card_last_four = CharField(max_length=8, null=True)
    billing_checkout_id = CharField(max_length=64, null=True)
    billing_order_id = CharField(max_length=64, null=True)
    billing_sync_started_at = DateTimeField(null=True)
    billing_sync_next_at = DateTimeField(null=True)
    billing_sync_attempts = IntegerField(default=0)

    # Brand & appearance (shown on the public price-list page)
    logo_url = TextField(null=True)  # data URL or hosted URL
    brand_color = CharField(max_length=9, null=True)  # hex, e.g. #7C3AED
    description = TextField(null=True)
    # Visual template for the public price list, including the Pencil editorial templates.
    list_design = CharField(max_length=32, null=True)
    # Optional background image for the public list + whether to tint it with the brand color.
    list_bg_url = TextField(null=True)
    list_bg_overlay = BooleanField(default=False)
    # Optional hero/header color for the public list (falls back to brand_color when null).
    list_hero_color = CharField(max_length=9, null=True)

    social_instagram = TextField(null=True)
    social_facebook = TextField(null=True)
    social_tiktok = TextField(null=True)
    social_website = TextField(null=True)
    social_whatsapp = CharField(max_length=20, null=True)
    leads_enabled = BooleanField(default=False)

    # Language & region
    language = CharField(max_length=5, default="es")
    timezone = CharField(max_length=64, default="America/Montevideo")

    # Whether the business offers home delivery; gates the cart's delivery option.
    delivery_enabled = BooleanField(default=False)

    # New businesses are visible in the marketplace by default. Coordinates only
    # affect distance ordering and are never exposed to other visitors.
    marketplace_enabled = BooleanField(default=True)
    marketplace_latitude = CharField(max_length=32, null=True)
    marketplace_longitude = CharField(max_length=32, null=True)
    business_category = CharField(max_length=32, null=True)
    # Public marketplace contact links.
    whatsapp_url = TextField(null=True)
    website_url = TextField(null=True)
    instagram_url = TextField(null=True)

    # Where the owner came from when the business was created: the first UTM
    # tags the browser saw (e.g. an influencer's link). Set once, never edited,
    # so campaigns can be judged by signups and payments, not only visits.
    signup_utm_source = CharField(max_length=100, null=True)
    signup_utm_medium = CharField(max_length=100, null=True)
    signup_utm_campaign = CharField(max_length=100, null=True)
    signup_utm_content = CharField(max_length=100, null=True)

    # Tax / legal data
    legal_name = CharField(max_length=255, null=True)
    tax_id = CharField(max_length=32, null=True)  # RUT / CUIT / etc.
    address = TextField(null=True)

    class Meta:
        table_name = "tenants"
