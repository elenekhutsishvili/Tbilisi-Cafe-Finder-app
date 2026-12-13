from math import isfinite
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Count, Q

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.response import Response

from accounts.permissions import (
    IsModeratorOrAdministrator,
    can_manage_cafe,
)

from .models import Cafes, CafeAmenities
from .serializers import (
    CafeCreateSerializer,
    CafeSerializer,
    CafeManagementSerializer,
    CafeUpdateSerializer,
)


AMENITY_NAMES = {
    "wifi": "Wi-Fi",
    "quiet": "Quiet Atmosphere",
    "laptop_friendly": "Laptop Friendly",
    "outdoor_seating": "Outdoor Seating",
    "pet_friendly": "Pet Friendly",
}


def get_language(request):
    language = request.query_params.get(
        "lang",
        "en",
    ).strip().lower()

    if language not in ("en", "ka"):
        return None

    return language


def get_user_coordinates(request):
    """Validate optional user coordinates from query parameters."""
    raw_latitude = request.query_params.get("user_latitude")
    raw_longitude = request.query_params.get("user_longitude")

    if raw_latitude is None and raw_longitude is None:
        return None, None

    if raw_latitude is None or raw_longitude is None:
        return None, (
            "user_latitude and user_longitude "
            "must be provided together."
        )

    try:
        latitude = float(raw_latitude)
        longitude = float(raw_longitude)
    except (ValueError, TypeError):
        return None, "Coordinates must be valid numbers."

    if not (
        isfinite(latitude)
        and isfinite(longitude)
        and -90 <= latitude <= 90
        and -180 <= longitude <= 180
    ):
        return None, "Coordinates are out of range."

    return (latitude, longitude), None


@api_view(["GET"])
def cafe_list(request):
    language = get_language(request)

    if language is None:
        return Response(
            {"error": "lang must be 'en' or 'ka'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user_coordinates, coordinate_error = get_user_coordinates(
        request
    )

    if coordinate_error:
        return Response(
            {"error": coordinate_error},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cafes = Cafes.objects.filter(is_active=True)

    search_query = request.query_params.get(
        "search",
        "",
    ).strip()

    if search_query:
        cafes = cafes.filter(
            Q(name_en__icontains=search_query)
            | Q(name_ka__icontains=search_query)
        )

    max_price_param = request.query_params.get("max_price")

    if max_price_param is not None:
        if max_price_param not in ("1", "2", "3"):
            return Response(
                {"error": "max_price must be 1, 2, or 3."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cafes = cafes.filter(
            price_level__lte=int(max_price_param)
        )

    selected_neighborhood = request.query_params.get(
        "neighborhood",
        "",
    ).strip()

    if selected_neighborhood:
        neighborhood_field = (
            f"neighborhood_{language}__iexact"
        )

        cafes = cafes.filter(
            **{
                neighborhood_field: selected_neighborhood,
            }
        )

    amenities_param = request.query_params.get(
        "amenities",
        "",
    )

    if amenities_param:
        selected_amenities = [
            amenity.strip().lower()
            for amenity in amenities_param.split(",")
        ]

        if any(not amenity for amenity in selected_amenities):
            return Response(
                {"error": "Amenity values cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        invalid_amenities = [
            amenity
            for amenity in selected_amenities
            if amenity not in AMENITY_NAMES
        ]

        if invalid_amenities:
            return Response(
                {
                    "error": "Unsupported amenities.",
                    "invalid_amenities": invalid_amenities,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        for amenity in set(selected_amenities):
            matching_cafe_ids = (
                CafeAmenities.objects.filter(
                    amenity__name_en=AMENITY_NAMES[amenity]
                ).values("cafe_id")
            )

            cafes = cafes.filter(
                cafe_id__in=matching_cafe_ids
            )

    cafes = cafes.annotate(
        average_rating=Avg(
            "reviews__rating",
            filter=Q(reviews__is_active=True),
        ),
        review_count=Count(
            "reviews",
            filter=Q(reviews__is_active=True),
            distinct=True,
        ),
    ).order_by("cafe_id")

    min_rating = request.query_params.get("min_rating")

    if min_rating is not None:
        try:
            rating_value = float(min_rating)
        except (TypeError, ValueError):
            rating_value = None

        if (
            rating_value is None
            or not isfinite(rating_value)
            or not 1 <= rating_value <= 5
            or (rating_value * 2) % 1 != 0
        ):
            return Response(
                {
                    "error": (
                        "min_rating must be between 1 and 5 "
                        "in increments of 0.5."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        cafes = cafes.filter(
            average_rating__gte=rating_value
        )

    serializer = CafeSerializer(
        cafes,
        many=True,
        context={
            "request": request,
            "user_coordinates": user_coordinates,
        },
    )

    return Response(
        {
            "count": cafes.count(),
            "results": serializer.data,
        }
    )


@api_view(["GET"])
def neighborhood_list(request):
    language = get_language(request)

    if language is None:
        return Response(
            {"error": "lang must be 'en' or 'ka'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    neighborhood_field = f"neighborhood_{language}"

    neighborhoods = (
        Cafes.objects.filter(is_active=True)
        .exclude(
            **{
                f"{neighborhood_field}__isnull": True,
            }
        )
        .exclude(
            **{
                f"{neighborhood_field}__exact": "",
            }
        )
        .order_by(neighborhood_field)
        .values_list(
            neighborhood_field,
            flat=True,
        )
        .distinct()
    )

    return Response(
        {
            "neighborhoods": list(neighborhoods),
        }
    )

@api_view(["GET"])
@permission_classes([IsModeratorOrAdministrator])
def cafe_management_list(request):
    cafes = Cafes.objects.all()

    # Moderators can see only their own cafés.
    if request.user.role_id == 3:
        cafes = cafes.filter(
            created_by_id=request.user.user_id
        )

    cafes = cafes.order_by("cafe_id")

    serializer = CafeManagementSerializer(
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

@api_view(["POST"])
@permission_classes([IsModeratorOrAdministrator])
def cafe_create(request):
    serializer = CafeCreateSerializer(
    data=request.data,
    context={"request": request},
    )

    serializer.is_valid(raise_exception=True)
    cafe = serializer.save()

    response_serializer = CafeSerializer(
        cafe,
        context={
            "request": request,
        },
    )

    return Response(
        response_serializer.data,
        status=status.HTTP_201_CREATED,
    )

@api_view(["PATCH"])
@permission_classes([IsModeratorOrAdministrator])
def cafe_update(request, cafe_id):
    cafe = get_object_or_404(
        Cafes,
        cafe_id=cafe_id,
    )

    if not can_manage_cafe(request.user, cafe):
        return Response(
            {"detail": "You do not have permission to manage this café."},
            status=status.HTTP_403_FORBIDDEN,
        )

    serializer = CafeUpdateSerializer(
        instance=cafe,
        data=request.data,
        partial=True,
    )

    serializer.is_valid(raise_exception=True)
    cafe = serializer.save()

    response_serializer = CafeSerializer(
        cafe,
        context={"request": request},
    )

    return Response(
        response_serializer.data,
        status=status.HTTP_200_OK,
    )
def set_cafe_active_status(request, cafe_id, is_active):
    cafe = get_object_or_404(
        Cafes,
        cafe_id=cafe_id,
    )

    if not can_manage_cafe(request.user, cafe):
        return Response(
            {"detail": "You do not have permission to manage this café."},
            status=status.HTTP_403_FORBIDDEN,
        )

    cafe.is_active = is_active
    cafe.updated_at = timezone.now()
    cafe.save(
        update_fields=[
            "is_active",
            "updated_at",
        ]
    )

    action = "reactivated" if is_active else "deactivated"

    return Response(
        {
            "message": f"Café {action} successfully.",
            "cafe_id": cafe.cafe_id,
            "is_active": cafe.is_active,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([IsModeratorOrAdministrator])
def deactivate_cafe(request, cafe_id):
    return set_cafe_active_status(
        request,
        cafe_id,
        False,
    )


@api_view(["POST"])
@permission_classes([IsModeratorOrAdministrator])
def reactivate_cafe(request, cafe_id):
    return set_cafe_active_status(
        request,
        cafe_id,
        True,
    )

@api_view(["GET"])
def cafe_detail(request, cafe_id):
    """Retrieve details for one active cafe."""

    language = get_language(request)

    if language is None:
        return Response(
            {"error": "lang must be 'en' or 'ka'."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    cafe = get_object_or_404(
        Cafes.objects.annotate(
            average_rating=Avg(
                "reviews__rating",
                filter=Q(reviews__is_active=True),
            ),
            review_count=Count(
                "reviews",
                filter=Q(reviews__is_active=True),
                distinct=True,
            ),
        ),
        cafe_id=cafe_id,
        is_active=True,
    )

    serializer = CafeSerializer(
        cafe,
        context={"request": request},
    )

    return Response(
        serializer.data,
        status=status.HTTP_200_OK,
    )
