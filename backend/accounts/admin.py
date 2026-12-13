from django.contrib import admin, messages
from django.utils import timezone

from .models import ModeratorRequest, Role, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = (
        "user_id",
        "email",
        "full_name",
        "role",
        "is_active",
        "created_at",
    )
    list_filter = ("role", "is_active")
    search_fields = ("email", "full_name")
    ordering = ("user_id",)
    list_select_related = ("role",)
    exclude = ("password",)
    readonly_fields = (
        "user_id",
        "email",
        "full_name",
        "role",
        "is_active",
        "inactive_since",
        "created_at",
    )
    actions = ("revoke_moderator_access",)

    @admin.action(description="Revoke Moderator access")
    def revoke_moderator_access(self, request, queryset):
        updated = queryset.filter(role_id=3).update(role_id=1)

        if updated:
            self.message_user(
                request,
                f"Moderator access revoked for {updated} user(s).",
                level=messages.SUCCESS,
            )
        else:
            self.message_user(
                request,
                "No selected users had Moderator access.",
                level=messages.WARNING,
            )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ("role_id", "role_name")
    readonly_fields = ("role_id", "role_name")

    def has_view_permission(self, request, obj=None):
        return bool(
            request.user
            and request.user.is_active
            and request.user.is_staff
        )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(ModeratorRequest)
class ModeratorRequestAdmin(admin.ModelAdmin):
    list_display = (
        "request_id",
        "user",
        "status",
        "requested_at",
        "reviewed_at",
        "reviewed_by",
    )
    list_filter = ("status",)
    search_fields = (
        "user__email",
        "user__full_name",
    )
    ordering = ("-requested_at",)
    list_select_related = ("user", "reviewed_by")
    readonly_fields = (
        "request_id",
        "user",
        "status",
        "reason",
        "requested_at",
        "reviewed_at",
        "reviewed_by",
    )
    actions = (
        "approve_selected",
        "reject_selected",
    )

    @admin.action(description="Approve selected Moderator requests")
    def approve_selected(self, request, queryset):
        pending_requests = queryset.filter(
            status=ModeratorRequest.Status.PENDING
        ).select_related("user")

        reviewed_at = timezone.now()
        approved = 0

        for moderator_request in pending_requests:
            moderator_request.status = (
                ModeratorRequest.Status.APPROVED
            )
            moderator_request.reviewed_by = request.user
            moderator_request.reviewed_at = reviewed_at
            moderator_request.save(
                update_fields=[
                    "status",
                    "reviewed_by",
                    "reviewed_at",
                ]
            )

            moderator_request.user.role_id = 3
            moderator_request.user.save(
                update_fields=["role_id"]
            )
            approved += 1

        self.message_user(
            request,
            f"{approved} Moderator request(s) approved.",
        )

    @admin.action(description="Reject selected Moderator requests")
    def reject_selected(self, request, queryset):
        pending_requests = queryset.filter(
            status=ModeratorRequest.Status.PENDING
        )

        rejected = pending_requests.update(
            status=ModeratorRequest.Status.REJECTED,
            reviewed_by=request.user,
            reviewed_at=timezone.now(),
        )

        self.message_user(
            request,
            f"{rejected} Moderator request(s) rejected.",
        )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False