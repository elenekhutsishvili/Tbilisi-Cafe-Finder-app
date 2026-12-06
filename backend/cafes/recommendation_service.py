
from .models import Cafes, CafeAmenities, CafeFoodCategories
from .scoring import calculate_distance

# Convert database amenity names into scoring keys
AMENITY_KEYS = {
    "Wi-Fi": "wifi",
    "Quiet Atmosphere": "quiet",
    "Laptop Friendly": "laptop_friendly",
    "Outdoor Seating": "outdoor_seating",
    "Pet Friendly": "pet_friendly",
}


def get_cafes_for_recommendations(user_lat=None, user_lon=None):
    # Get all active cafes from PostgreSQL
    cafes = list(
        Cafes.objects.filter(is_active=True)
        .order_by("cafe_id")
    )

    # Prepare amenities and food categories for each cafe
    amenities_by_cafe = {
        cafe.cafe_id: set()
        for cafe in cafes
    }

    categories_by_cafe = {
        cafe.cafe_id: set()
        for cafe in cafes
    }

    # Retrieve cafe amenities from the database
    amenity_relationships = CafeAmenities.objects.filter(
        cafe_id__in=amenities_by_cafe.keys()
    ).values_list("cafe_id", "amenity__name")

    for cafe_id, amenity_name in amenity_relationships:
        key = AMENITY_KEYS.get(amenity_name)

        if key:
            amenities_by_cafe[cafe_id].add(key)

    # Retrieve cafe food categories from PostgreSQL
    category_relationships = CafeFoodCategories.objects.filter(
        cafe_id__in=categories_by_cafe.keys()
    ).values_list("cafe_id", "category_id")

    for cafe_id, category_id in category_relationships:
        categories_by_cafe[cafe_id].add(category_id)

    # Convert database records into scoring format
    cafe_data = []

    for cafe in cafes:
        latitude = float(cafe.latitude)
        longitude = float(cafe.longitude)

        # Calculate distance if user location is available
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
            "name": cafe.name,
            "price_level": cafe.price_level,
            "distance_km": distance_km,
            "amenities": amenities_by_cafe[cafe.cafe_id],
            "food_category_ids": categories_by_cafe[cafe.cafe_id],
            "is_active": cafe.is_active,
            "latitude": latitude,
            "longitude": longitude,
            "address": cafe.address,
            "neighborhood": cafe.neighborhood,
            "image_url": cafe.image_url,
        })

    return cafe_data
