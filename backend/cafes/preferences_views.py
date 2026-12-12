
from django.db import transaction
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Amenities,
    FoodCategories,
    PreferenceAmenities,
    UserPreferences,
)
from .recommendation_service import AMENITY_KEYS


VALID_SELECTIONS = [
    "required",
    "preferred",
    "no_preference",
]


class PreferenceSerializer(serializers.Serializer):
    max_price_level = serializers.IntegerField(
        allow_null=True,
    )

    max_distance_km = serializers.IntegerField(
        allow_null=True,
    )

    preferred_food_category_id = serializers.IntegerField(
        allow_null=True,
    )

    amenities = serializers.DictField(
        child=serializers.ChoiceField(
            choices=VALID_SELECTIONS,
        ),
    )

    def validate_max_price_level(self, value):
        if value is not None and value not in (1, 2, 3):
            raise serializers.ValidationError(
                "Price must be 1, 2, or 3."
            )
        return value

    def validate_max_distance_km(self, value):
        if value is not None and value not in (1, 3, 5):
            raise serializers.ValidationError(
                "Distance must be 1, 3, or 5 km."
            )
        return value

    def validate_preferred_food_category_id(self, value):
        if value is not None:
            exists = FoodCategories.objects.filter(
                category_id=value
            ).exists()

            if not exists:
                raise serializers.ValidationError(
                    "Food category does not exist."
                )

        return value

    def validate_amenities(self, value):
        valid_keys = set(AMENITY_KEYS.values())

        if set(value) - valid_keys:
            raise serializers.ValidationError(
                "Invalid amenity keys."
            )

        return value


def serialize_saved_preferences(preference):
    # Default amenity selections
    amenities = {
        key: "no_preference"
        for key in AMENITY_KEYS.values()
    }

    if preference is None:
        return {
            "max_price_level": None,
            "max_distance_km": None,
            "preferred_food_category_id": None,
            "amenities": amenities,
            "updated_at": None,
        }

    # Retrieve saved amenity selections
    saved_amenities = (
        PreferenceAmenities.objects
        .filter(user=preference)
        .select_related("amenity")
    )

    for item in saved_amenities:
        key = AMENITY_KEYS.get(
            item.amenity.name_en
        )

        if key:
            amenities[key] = item.selection

    return {
        "max_price_level": preference.max_price_level,
        "max_distance_km": preference.max_distance_km,
        "preferred_food_category_id":
            preference.preferred_food_category_id,
        "amenities": amenities,
        "updated_at": preference.updated_at,
    }


class PreferencesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Retrieve only the logged-in user's preferences
        preference = UserPreferences.objects.filter(
            user=request.user
        ).first()

        return Response(
            serialize_saved_preferences(preference),
            status=status.HTTP_200_OK,
        )

    def put(self, request):
        if not isinstance(request.data, dict):
            return Response(
                {"error": "Invalid preference data."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Convert empty dropdown values to null
        data = request.data.copy()

        for field in (
            "max_price_level",
            "max_distance_km",
            "preferred_food_category_id",
        ):
            if data.get(field) == "":
                data[field] = None

        serializer = PreferenceSerializer(data=data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        values = serializer.validated_data
        selected_amenities = values["amenities"]

        # Match stable amenity keys to database IDs
        amenity_ids = {
            AMENITY_KEYS[name]: amenity_id
            for name, amenity_id in (
                Amenities.objects.filter(
                    name_en__in=AMENITY_KEYS.keys()
                ).values_list("name_en", "amenity_id")
            )
        }

        if set(amenity_ids) != set(AMENITY_KEYS.values()):
            return Response(
                {"error": "Amenity data is incomplete."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # Save preferences and amenities together
        with transaction.atomic():
            preference, created = (
                UserPreferences.objects.update_or_create(
                    user=request.user,
                    defaults={
                        "max_price_level":
                            values["max_price_level"],
                        "max_distance_km":
                            values["max_distance_km"],
                        "preferred_food_category_id":
                            values["preferred_food_category_id"],
                        "updated_at": timezone.now(),
                    },
                )
            )

            # Replace previous amenity selections
            PreferenceAmenities.objects.filter(
                user=preference
            ).delete()

            PreferenceAmenities.objects.bulk_create([
                PreferenceAmenities(
                    user=preference,
                    amenity_id=amenity_ids[key],
                    selection=selected_amenities.get(
                        key,
                        "no_preference",
                    ),
                )
                for key in AMENITY_KEYS.values()
            ])

        return Response(
            serialize_saved_preferences(preference),
            status=status.HTTP_200_OK,
        )
