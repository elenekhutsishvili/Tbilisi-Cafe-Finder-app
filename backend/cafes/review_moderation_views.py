
from urllib import request

from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import (
    IsModeratorOrAdministrator,
    can_manage_cafe,
)

from .models import Cafes, Review
from accounts.models import User


@api_view(["PATCH"])
@permission_classes([IsModeratorOrAdministrator])
def moderate_review(request, review_id):
    """Allow moderators and administrators to hide or restore reviews."""

    review = get_object_or_404(
    Review.objects.select_related("cafe"),
    review_id=review_id,
    )

    if not can_manage_cafe(request.user, review.cafe):
        return Response(
        {
            "detail": (
                "You do not have permission to moderate "
                "reviews for this café."
            )
        },
        status=status.HTTP_403_FORBIDDEN,
    )

    is_active = request.data.get("is_active")

    if not isinstance(is_active, bool):
        return Response(
            {"error": "is_active must be true or false."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    review.is_active = is_active
    review.updated_at = timezone.now()
    review.save(update_fields=["is_active", "updated_at"])

    return Response(
        {
            "message": "Review visibility updated successfully.",
            "review_id": review.review_id,
            "is_active": review.is_active,
        },
        status=status.HTTP_200_OK,
    )

@api_view(["GET"])
@permission_classes([IsModeratorOrAdministrator])
def moderation_reviews_list(request, cafe_id):
    """List active and hidden reviews for moderators."""

    cafe = get_object_or_404(
    Cafes,
    cafe_id=cafe_id,
)
    if not can_manage_cafe(request.user, cafe):
        return Response(
        {
            "detail": (
                "You do not have permission to moderate "
                "reviews for this café."
            )
        },
        status=status.HTTP_403_FORBIDDEN,
    )

    reviews = list(
        Review.objects.filter(
            cafe_id=cafe_id,
        ).order_by("-created_at")
    )

    user_ids = [review.user_id for review in reviews]

    user_names = dict(
        User.objects.filter(
            user_id__in=user_ids
        ).values_list("user_id", "full_name")
    )

    results = [
        {
            "review_id": review.review_id,
            "cafe_id": review.cafe_id,
            "rating": review.rating,
            "review_text": review.review_text,
            "reviewer": user_names.get(
                review.user_id,
                "Unknown user",
            ),
            "is_active": review.is_active,
            "is_own_review": (
                request.user.is_authenticated
                and review.user_id == request.user.pk
            ),
            "created_at": review.created_at,

        }
        for review in reviews
    ]

    return Response(
        {
            "count": len(results),
            "results": results,
        },
        status=status.HTTP_200_OK,
    )
