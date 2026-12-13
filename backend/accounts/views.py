import hashlib
import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import (
    urlsafe_base64_decode,
    urlsafe_base64_encode,
)

from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import EmailVerification, ModeratorRequest, User
from .permissions import IsAdministrator, IsAuthenticatedActiveUser
from .serializers import (
    ModeratorRequestSerializer,
    RegistrationSerializer,
    UserSerializer,
)


def hash_verification_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def has_unverified_email(user):
    verification = getattr(
        user,
        "email_verification",
        None,
    )

    return (
        verification is not None
        and verification.verified_at is None
    )


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        raw_token = secrets.token_urlsafe(32)

        EmailVerification.objects.create(
            user=user,
            token_hash=hash_verification_token(raw_token),
            expires_at=timezone.now() + timedelta(hours=24),
        )

        uid = urlsafe_base64_encode(force_bytes(user.pk))

        verification_url = (
            f"{settings.FRONTEND_URL}/verify-email/"
            f"{uid}/{raw_token}"
        )

        send_mail(
            subject="Verify your Tbilisi Café Finder email",
            message=(
                "Welcome to Tbilisi Café Finder.\n\n"
                "Verify your email by opening this link:\n\n"
                f"{verification_url}\n\n"
                "This link expires in 24 hours."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )

        return Response(
            {
                "detail": (
                    "Registration successful. "
                    "Please verify your email before logging in."
                ),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, uidb64, token):
        try:
            user_id = force_str(
                urlsafe_base64_decode(uidb64)
            )
            user = User.objects.get(pk=user_id)
        except (
            TypeError,
            ValueError,
            OverflowError,
            User.DoesNotExist,
        ):
            return Response(
                {"detail": "Invalid verification link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification = getattr(
            user,
            "email_verification",
            None,
        )

        if verification is None:
            return Response(
                {"detail": "Invalid verification link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if verification.verified_at is not None:
            return Response(
                {
                    "detail": (
                        "Email has already been verified."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if verification.expires_at < timezone.now():
            return Response(
                {
                    "detail": (
                        "This verification link has expired."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not hmac.compare_digest(
            verification.token_hash,
            hash_verification_token(token),
        ):
            return Response(
                {"detail": "Invalid verification link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification.verified_at = timezone.now()
        verification.save(
            update_fields=["verified_at"]
        )

        return Response(
            {"detail": "Email verified successfully."},
            status=status.HTTP_200_OK,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get(
            "email",
            "",
        ).strip().lower()

        password = request.data.get(
            "password",
            "",
        )

        if not email or not password:
            return Response(
                {
                    "detail": (
                        "Email and password are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(
            request=request,
            username=email,
            password=password,
        )

        if user is None:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if has_unverified_email(user):
            return Response(
                {
                    "detail": (
                        "Please verify your email "
                        "before logging in."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        token, created = Token.objects.get_or_create(
            user=user
        )

        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(
            user=request.user
        ).delete()

        return Response(
            {"detail": "Successfully logged out."},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            UserSerializer(request.user).data,
            status=status.HTTP_200_OK,
        )


class DeactivateAccountView(APIView):
    permission_classes = [IsAuthenticatedActiveUser]

    def post(self, request):
        confirmed = request.data.get(
            "confirm",
            False,
        )

        if confirmed is not True:
            return Response(
                {
                    "detail": (
                        "Account deactivation must "
                        "be confirmed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user
        user.is_active = False
        user.inactive_since = timezone.now()

        user.save(
            update_fields=[
                "is_active",
                "inactive_since",
            ]
        )

        Token.objects.filter(
            user=user
        ).delete()

        return Response(
            {
                "detail": (
                    "Account deactivated successfully."
                )
            },
            status=status.HTTP_200_OK,
        )


class ReactivateAccountView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get(
            "email",
            "",
        ).strip().lower()

        password = request.data.get(
            "password",
            "",
        )

        if not email or not password:
            return Response(
                {
                    "detail": (
                        "Email and password are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.get(
                email__iexact=email,
                is_active=False,
            )
        except User.DoesNotExist:
            return Response(
                {"detail": "Invalid account information."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.check_password(password):
            return Response(
                {"detail": "Invalid account information."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.is_active = True
        user.inactive_since = None

        user.save(
            update_fields=[
                "is_active",
                "inactive_since",
            ]
        )

        if has_unverified_email(user):
            return Response(
                {
                    "detail": (
                        "Please verify your email "
                        "before logging in."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        token, created = Token.objects.get_or_create(
            user=user
        )

        return Response(
            {
                "token": token.key,
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class ModeratorRequestView(APIView):
    permission_classes = [IsAuthenticatedActiveUser]

    def get(self, request):
        moderator_request = (
            ModeratorRequest.objects
            .filter(user=request.user)
            .first()
        )

        if moderator_request is None:
            return Response(
                {"status": "none"},
                status=status.HTTP_200_OK,
            )

        return Response(
            ModeratorRequestSerializer(
                moderator_request
            ).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        if request.user.role_id != 1:
            return Response(
                {
                    "detail": (
                        "Only Regular Users can request "
                        "Moderator status."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing_request = (
            ModeratorRequest.objects
            .filter(
                user=request.user,
                status=ModeratorRequest.Status.PENDING,
            )
            .first()
        )

        if existing_request is not None:
            return Response(
                {
                    "detail": (
                        "You already have a pending request."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = request.data.get(
            "reason",
            "",
        ).strip()

        moderator_request = ModeratorRequest.objects.create(
            user=request.user,
            reason=reason,
        )

        return Response(
            ModeratorRequestSerializer(
                moderator_request
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AdminModeratorRequestListView(APIView):
    permission_classes = [IsAdministrator]

    def get(self, request):
        requests = ModeratorRequest.objects.all()

        return Response(
            ModeratorRequestSerializer(
                requests,
                many=True,
            ).data,
            status=status.HTTP_200_OK,
        )


class AdminReviewModeratorRequestView(APIView):
    permission_classes = [IsAdministrator]

    def post(self, request, request_id):
        decision = request.data.get(
            "decision",
            "",
        ).strip().lower()

        if decision not in ["approve", "reject"]:
            return Response(
                {
                    "detail": (
                        "Decision must be either "
                        "'approve' or 'reject'."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            moderator_request = ModeratorRequest.objects.get(
                request_id=request_id
            )
        except ModeratorRequest.DoesNotExist:
            return Response(
                {
                    "detail": (
                        "Moderator request not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if (
            moderator_request.status
            != ModeratorRequest.Status.PENDING
        ):
            return Response(
                {
                    "detail": (
                        "This request has already been reviewed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        moderator_request.status = (
            ModeratorRequest.Status.APPROVED
            if decision == "approve"
            else ModeratorRequest.Status.REJECTED
        )

        moderator_request.reviewed_by = request.user
        moderator_request.reviewed_at = timezone.now()

        moderator_request.save(
            update_fields=[
                "status",
                "reviewed_by",
                "reviewed_at",
            ]
        )

        if decision == "approve":
            moderator_request.user.role_id = 3
            moderator_request.user.save(
                update_fields=["role_id"]
            )

        return Response(
            ModeratorRequestSerializer(
                moderator_request
            ).data,
            status=status.HTTP_200_OK,
        )

class AdminRevokeModeratorView(APIView):
    permission_classes = [IsAdministrator]

    def post(self, request, user_id):
        try:
            user = User.objects.get(user_id=user_id)
        except User.DoesNotExist:
            return Response(
                {"detail": "User not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if user.role_id != 3:
            return Response(
                {"detail": "User is not a Moderator."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.role_id = 1
        user.save(update_fields=["role_id"])

        return Response(
            {
                "message": "Moderator access revoked successfully.",
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )

class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get(
            "email",
            "",
        ).strip().lower()

        if not email:
            return Response(
                {"detail": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=True,
        ).first()

        if user is not None:
            uid = urlsafe_base64_encode(
                force_bytes(user.pk)
            )

            token = default_token_generator.make_token(
                user
            )

            reset_url = (
                f"{settings.FRONTEND_URL}/reset-password/"
                f"{uid}/{token}"
            )

            send_mail(
                subject=(
                    "Reset your Tbilisi Café Finder password"
                ),
                message=(
                    "Use the following link to reset "
                    "your password:\n\n"
                    f"{reset_url}\n\n"
                    "This link can only be used once."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
            )

        return Response(
            {
                "detail": (
                    "If an active account exists with "
                    "this email, a password-reset link "
                    "has been sent."
                )
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, uidb64, token):
        new_password = request.data.get(
            "password",
            "",
        )

        password_confirmation = request.data.get(
            "password_confirmation",
            "",
        )

        if len(new_password) < 8:
            return Response(
                {
                    "detail": (
                        "Password must contain at least "
                        "8 characters."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_password != password_confirmation:
            return Response(
                {"detail": "Passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(
                urlsafe_base64_decode(uidb64)
            )

            user = User.objects.get(
                pk=user_id,
                is_active=True,
            )
        except (
            TypeError,
            ValueError,
            OverflowError,
            User.DoesNotExist,
        ):
            return Response(
                {
                    "detail": (
                        "Invalid or expired reset link."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(
            user,
            token,
        ):
            return Response(
                {
                    "detail": (
                        "Invalid or expired reset link."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        Token.objects.filter(
            user=user
        ).delete()

        return Response(
            {
                "detail": (
                    "Password has been reset successfully."
                )
            },
            status=status.HTTP_200_OK,
        )