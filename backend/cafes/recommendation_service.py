from .models import Cafes, CafeAmenities, CafeFoodCategories
from .scoring import calculate_distance
from django.db.models import Avg, Q


# Convert English database amenity names into stable scoring keys.
# These keys must remain the same regardless of interface language.
AMENITY_KEYS = {
    "Wi-Fi": "wifi",
    "Quiet Atmosphere": "quiet",
    "Laptop Friendly": "laptop_friendly",
    "Outdoor Seating": "outdoor_seating",
    "Pet Friendly": "pet_friendly",
}


def get_cafes_for_recommendations(
    user_lat=None,
    user_lon=None,
    language="en",
):
    # Only English and Georgian are supported.
    language = "ka" if language == "ka" else "en"

    # Get all active cafes from PostgreSQL.
    cafes = list(
    Cafes.objects.filter(is_active=True)
    .annotate(
        average_rating=Avg(
            "reviews__rating",
            filter=Q(reviews__is_active=True),
        )
    )
    .order_by("cafe_id")
)

    # Prepare amenities and food categories for each cafe.
    amenities_by_cafe = {
        cafe.cafe_id: set()
        for cafe in cafes
    }

    categories_by_cafe = {
        cafe.cafe_id: set()
        for cafe in cafes
    }

    # Use English amenity names for stable recommendation keys.
    amenity_relationships = CafeAmenities.objects.filter(
        cafe_id__in=amenities_by_cafe.keys()
    ).values_list("cafe_id", "amenity__name_en")

    for cafe_id, amenity_name in amenity_relationships:
        key = AMENITY_KEYS.get(amenity_name)

        if key:
            amenities_by_cafe[cafe_id].add(key)

    # Retrieve cafe food categories from PostgreSQL.
    category_relationships = CafeFoodCategories.objects.filter(
        cafe_id__in=categories_by_cafe.keys()
    ).values_list("cafe_id", "category_id")

    for cafe_id, category_id in category_relationships:
        categories_by_cafe[cafe_id].add(category_id)

    # Convert database records into recommendation scoring format.
    cafe_data = []

    for cafe in cafes:
        latitude = float(cafe.latitude)
        longitude = float(cafe.longitude)
        average_rating = getattr(cafe, "average_rating", None)

        distance_km = None

        if user_lat is not None and user_lon is not None:
            distance_km = calculate_distance(
                user_lat,
                user_lon,
                latitude,
                longitude,
            )

        cafe_data.append({
            "cafe_id": cafe.cafe_id,
            "name": getattr(cafe, f"name_{language}"),
            "price_level": cafe.price_level,
            "average_rating": (
                round(float(average_rating), 2)
                if average_rating is not None
                else None
                ),
            "distance_km": distance_km,
            "amenities": amenities_by_cafe[cafe.cafe_id],
            "food_category_ids": categories_by_cafe[cafe.cafe_id],
            "is_active": cafe.is_active,
            "latitude": latitude,
            "longitude": longitude,
            "address": getattr(cafe, f"address_{language}"),
            "neighborhood": getattr(
                cafe,
                f"neighborhood_{language}",
            ),
            "image_url": cafe.image_url,
        })

    return cafe_data