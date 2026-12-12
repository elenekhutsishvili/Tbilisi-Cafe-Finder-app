
from django.db.models import Avg, Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from accounts.permissions import IsAuthenticatedActiveUser

from .models import Cafes, Favorite
from .serializers import CafeSerializer


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticatedActiveUser])
def favorites_list(request):
    """List or add favorites for the logged-in user."""

    if request.method == "GET":
        language = request.query_params.get("lang", "en")

        if language not in ("en", "ka"):
            return Response(
                {"error": "Language must be en or ka."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cafes = (
            Cafes.objects.filter(
                favorites__user_id=request.user.pk,
                is_active=True,
            )
            .annotate(
                average_rating=Avg(
                    "reviews__rating",
                    filter=Q(reviews__is_active=True),
                ),
                review_count=Count(
                    "reviews",
                    filter=Q(reviews__is_active=True),
                    distinct=True,
                ),
            )
            .order_by("-favorites__created_at")
        )

        serializer = CafeSerializer(
            cafes,
            many=True,
            context={"request": request},
        )

        return Response(
            {
                "count": cafes.count(),
                "results": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    cafe_id = request.data.get("cafe_id")

    if type(cafe_id) is not int or cafe_id <= 0:
        return Response(
            {"error": "cafe_id must be a positive integer."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cafe = get_object_or_404(
        Cafes,
        cafe_id=cafe_id,
        is_active=True,
    )

    favorite, created = Favorite.objects.get_or_create(
        user_id=request.user.pk,
        cafe_id=cafe.cafe_id,
        defaults={"created_at": timezone.now()},
    )

    return Response(
        {
            "message": (
                "Cafe added to favorites."
                if created
                else "Cafe is already in favorites."
            ),
            "cafe_id": cafe.cafe_id,
            "created": created,
        },
        status=(
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        ),
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticatedActiveUser])
def favorite_delete(request, cafe_id):
    """Remove a cafe from the logged-in user's favorites."""

    favorite = get_object_or_404(
        Favorite,
        user_id=request.user.pk,
        cafe_id=cafe_id,
    )

    favorite.delete()

    return Response(
        status=status.HTTP_204_NO_CONTENT
    )
