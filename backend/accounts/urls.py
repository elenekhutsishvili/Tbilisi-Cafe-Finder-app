from django.urls import path
from .views import (
    AdminModeratorRequestListView,
    AdminReviewModeratorRequestView,
    DeactivateAccountView,
    LoginView,
    LogoutView,
    MeView,
    ModeratorRequestView,
    ReactivateAccountView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    VerifyEmailView,
    AdminRevokeModeratorView,
)

from .views import (
    DeactivateAccountView,
    LoginView,
    LogoutView,
    MeView,
    ReactivateAccountView,
    RegisterView,
)


urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("me/", MeView.as_view(), name="me"),
    path(
        "deactivate/",
        DeactivateAccountView.as_view(),
        name="deactivate-account",
    ),
    path(
        "reactivate/",
        ReactivateAccountView.as_view(),
        name="reactivate-account",
    ),
    path(
        "moderator-request/",
         ModeratorRequestView.as_view(),
         name="moderator-request",
    ),
    path(
         "admin/moderator-requests/",
         AdminModeratorRequestListView.as_view(),
         name="admin-moderator-requests",
    ),
    path(
         "admin/moderator-requests/<int:request_id>/review/",
         AdminReviewModeratorRequestView.as_view(),
         name="admin-review-moderator-request",
     ),
    path(
         "password-reset/",
         PasswordResetRequestView.as_view(),
         name="password-reset-request",
     ),
     path(
          "password-reset/<uidb64>/<token>/",
          PasswordResetConfirmView.as_view(),
          name="password-reset-confirm",
     ),
     path(
          "verify-email/<uidb64>/<token>/",
          VerifyEmailView.as_view(),
          name="verify-email",
          ),
     path(
          "admin/users/<int:user_id>/revoke-moderator/",
           AdminRevokeModeratorView.as_view(),
           name="admin-revoke-moderator",
           ),
]
