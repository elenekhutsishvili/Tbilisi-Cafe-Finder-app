from django.contrib import admin
from django.utils import timezone

from .models import Cafes, Review


@admin.register(Cafes)
class CafeAdmin(admin.ModelAdmin):
    list_display = (
        "cafe_id",
        "name_en",
        "name_ka",
        "created_by",
        "price_level",
        "is_active",
        "created_at",
        "updated_at",
    )
    list_filter = ("is_active", "price_level")
    search_fields = (
        "name_en",
        "name_ka",
        "address_en",
        "address_ka",
        "neighborhood_en",
        "neighborhood_ka",
        "created_by__email",
    )
    ordering = ("cafe_id",)
    list_select_related = ("created_by",)
    readonly_fields = (
        "cafe_id",
        "created_by",
        "created_at",
        "updated_at",
        "image_url",
    )
    actions = (
        "deactivate_selected",
        "reactivate_selected",
    )

    @admin.action(description="Deactivate selected cafés")
    def deactivate_selected(self, request, queryset):
        updated = queryset.update(
            is_active=False,
            updated_at=timezone.now(),
        )
        self.message_user(
            request,
            f"{updated} café(s) deactivated.",
        )

    @admin.action(description="Reactivate selected cafés")
    def reactivate_selected(self, request, queryset):
        updated = queryset.update(
            is_active=True,
            updated_at=timezone.now(),
        )
        self.message_user(
            request,
            f"{updated} café(s) reactivated.",
        )

    def save_model(self, request, obj, form, change):
        current_time = timezone.now()

        if not change:
            obj.created_by = request.user
            obj.created_at = current_time
            obj.is_active = True

        obj.updated_at = current_time
        super().save_model(request, obj, form, change)

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = (
        "review_id",
        "cafe",
        "user_id",
        "rating",
        "is_active",
        "created_at",
        "updated_at",
    )
    list_filter = ("is_active", "rating")
    search_fields = (
        "review_text",
        "cafe__name_en",
        "cafe__name_ka",
    )
    ordering = ("-created_at",)
    readonly_fields = (
        "review_id",
        "cafe",
        "user_id",
        "rating",
        "review_text",
        "created_at",
        "updated_at",
    )
    actions = (
        "deactivate_selected",
        "restore_selected",
    )

    @admin.action(description="Deactivate selected reviews")
    def deactivate_selected(self, request, queryset):
        updated = queryset.update(
            is_active=False,
            updated_at=timezone.now(),
        )
        self.message_user(
            request,
            f"{updated} review(s) deactivated.",
        )

    @admin.action(description="Restore selected reviews")
    def restore_selected(self, request, queryset):
        updated = queryset.update(
            is_active=True,
            updated_at=timezone.now(),
        )
        self.message_user(
            request,
            f"{updated} review(s) restored.",
        )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
