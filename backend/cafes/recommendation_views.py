from math import isfinite

from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import FoodCategories, UserPreferences
from .preferences_views import serialize_saved_preferences
from .recommendation_service import get_cafes_for_recommendations
from .scoring import recommend_cafes


VALID_AMENITIES = {
    "wifi",
    "quiet",
    "laptop_friendly",
    "outdoor_seating",
    "pet_friendly",
}

VALID_SELECTIONS = {
    "required",
    "preferred",
    "no_preference",
}


@api_view(["GET", "POST"])
def recommendation_list(request):


    # Select the language for recommendation results.
    language = request.query_params.get("lang", "en").strip().lower()

    if language not in ("en", "ka"):
        return Response(
            {"error": "lang must be 'en' or 'ka'."},
            status=status.HTTP_400_BAD_REQUEST,
        )


    user_lat = None
    user_lon = None

    if request.method == "POST":
        data = request.data

        if not isinstance(data, dict):
            return Response(
                {"error": "Invalid preference data."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 1. PRICE PREFERENCES
        raw_price = data.get("max_price_level")

        try:
            max_price = (
                int(raw_price)
                if raw_price not in (None, "")
                else None
            )
        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid price level."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if max_price is not None and max_price not in (1, 2, 3):
            return Response(
                {"error": "Unsupported price level."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 2. AMENITY PREFERENCES
        amenities = data.get("amenities", {})

        if not isinstance(amenities, dict):
            return Response(
                {"error": "Invalid amenities."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            set(amenities) - VALID_AMENITIES
            or any(
                selection not in VALID_SELECTIONS
                for selection in amenities.values()
            )
        ):
            return Response(
                {"error": "Unsupported amenity preferences."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 3. DISTANCE PREFERENCE
        raw_distance = data.get("max_distance_km")

        try:
            max_distance = (
                int(raw_distance)
                if raw_distance not in (None, "")
                else None
            )
        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid distance preference."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if max_distance is not None and max_distance not in (1, 3, 5):
            return Response(
                {"error": "Distance must be 1, 3, or 5 km."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 4. FOOD CATEGORY PREFERENCE
        raw_food = data.get("preferred_food_category_id")

        try:
            preferred_food = (
                int(raw_food)
                if raw_food not in (None, "")
                else None
            )
        except (ValueError, TypeError):
            return Response(
                {"error": "Invalid food category."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if preferred_food is not None:
            if not FoodCategories.objects.filter(
                category_id=preferred_food
            ).exists():
                return Response(
                    {"error": "Food category does not exist."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # 5. USER LOCATION
        # Location is optional. If unavailable, distance scoring is skipped.
        if max_distance is not None:
            raw_lat = data.get("user_latitude")
            raw_lon = data.get("user_longitude")

            # If no coordinates are provided, continue without distance scoring.
            if raw_lat in (None, "") and raw_lon in (None, ""):
                pass

            # If only one coordinate is provided, reject the request.
            elif raw_lat in (None, "") or raw_lon in (None, ""):
                return Response(
                    {
                        "error": (
                            "Both location coordinates "
                            "must be provided together."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            else:
                try:
                    user_lat = float(raw_lat)
                    user_lon = float(raw_lon)
                except (ValueError, TypeError):
                    return Response(
                        {"error": "Invalid location coordinates."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if (
                    not isfinite(user_lat)
                    or not isfinite(user_lon)
                    or not (-90 <= user_lat <= 90)
                    or not (-180 <= user_lon <= 180)
                ):
                    return Response(
                        {
                            "error": (
                                "Location coordinates "
                                "are out of range."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        # 6. NEIGHBORHOOD FILTER
        neighborhood = data.get("neighborhood", "")

        if not isinstance(neighborhood, str):
            return Response(
                {"error": "Invalid neighborhood."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        neighborhood = neighborhood.strip()

        # 7. BUILD USER PREFERENCES
        preferences = {
            "max_price_level": max_price,
            "max_distance_km": max_distance,
            "amenities": amenities,
            "preferred_food_category_id": preferred_food,
        }

    else:
        # Default preferences for users who have not saved any.
        preferences = {
            "max_price_level": 2,
            "max_distance_km": None,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
            },
            "preferred_food_category_id": None,
        }

        # Use saved preferences for authenticated users.
        if request.user.is_authenticated:
            saved = UserPreferences.objects.filter(
                user=request.user
            ).first()

            if saved is not None:
                data = serialize_saved_preferences(saved)

                preferences = {
                    "max_price_level": data["max_price_level"],
                    "max_distance_km": data["max_distance_km"],
                    "amenities": data["amenities"],
                    "preferred_food_category_id": data[
                        "preferred_food_category_id"
                    ],
                }

        neighborhood = ""

        # Optional user location from GET query parameters.
        raw_lat = request.query_params.get("lat")
        raw_lon = request.query_params.get("lng")

        if raw_lat is not None or raw_lon is not None:
            if raw_lat in (None, "") or raw_lon in (None, ""):
                return Response(
                    {"error": "Both lat and lng are required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                user_lat = float(raw_lat)
                user_lon = float(raw_lon)
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid location coordinates."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if (
                not isfinite(user_lat)
                or not isfinite(user_lon)
                or not (-90 <= user_lat <= 90)
                or not (-180 <= user_lon <= 180)
            ):
                return Response(
                    {"error": "Location coordinates are out of range."},
                    status=status.HTTP_400_BAD_REQUEST,
                )



    # 8. RETRIEVE CAFES FROM POSTGRESQL
    cafes = get_cafes_for_recommendations(
        user_lat=user_lat,
        user_lon=user_lon,
        language=language,
    )

    # 9. FILTER BY NEIGHBORHOOD
    if neighborhood:
        cafes = [
            cafe for cafe in cafes
            if (cafe.get("neighborhood") or "").casefold()
            == neighborhood.casefold()
        ]

    # 10. SCORE AND RANK CAFES
    recommendations = recommend_cafes(
        preferences,
        cafes,
        language=language,
    )

    # 11. RETURN RESULTS
    return Response({
        "count": len(recommendations),
        "results": recommendations,
    })
