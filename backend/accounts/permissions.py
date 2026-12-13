from rest_framework.permissions import BasePermission


class IsAdministrator(BasePermission):
    message = "Administrator permission is required."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role_id == 2
        )


class IsModeratorOrAdministrator(BasePermission):
    message = "Moderator or Administrator permission is required."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.role_id in [2, 3]
        )


class IsAuthenticatedActiveUser(BasePermission):
    message = "An active authenticated account is required."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_active
        )

def can_manage_cafe(user, cafe):
    if not (
        user
        and user.is_authenticated
        and user.is_active
    ):
        return False

    # Administrators can manage every café.
    if user.role_id == 2:
        return True

    # Moderators can manage only cafés they created.
    return (
        user.role_id == 3
        and cafe.created_by_id == user.user_id
    )