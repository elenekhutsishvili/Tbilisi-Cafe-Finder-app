
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsModeratorOrAdministrator
from .models import Review


@api_view(["PATCH"])
@permission_classes([IsModeratorOrAdministrator])
def moderate_review(request, review_id):
    """Allow moderators and administrators to hide or restore reviews."""

    review = get_object_or_404(Review, review_id=review_id)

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
