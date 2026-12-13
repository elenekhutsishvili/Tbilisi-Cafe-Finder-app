from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from .models import (
    Amenities,
    CafeAmenities,
    Cafes,
    FoodCategories,
    CafeFoodCategories,
)
from .scoring import calculate_distance


class CafeSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    image_urls = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()
    neighborhood = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    amenities = serializers.SerializerMethodField()
    food_categories = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Cafes
        fields = [
            "distance_km",
            "cafe_id",
            "name",
            "name_en",
            "name_ka",
            "description",
            "description_en",
            "description_ka",
            "neighborhood",
            "neighborhood_en",
            "neighborhood_ka",
            "address",
            "address_en",
            "address_ka",
            "latitude",
            "longitude",
            "price_level",
            "opening_hours",
            "image_url",
            "image_urls",
            "amenities",
            "food_categories",
            "average_rating",
            "review_count",
            "created_by_name",
        ]

    def get_language(self):
        request = self.context.get("request")

        if request is None:
            return "en"

        language = request.query_params.get(
            "lang",
            "en",
        ).strip().lower()

        return language if language in ("en", "ka") else "en"

    def get_name(self, cafe):
        language = self.get_language()
        return getattr(cafe, f"name_{language}")

    def get_description(self, cafe):
        language = self.get_language()
        return getattr(cafe, f"description_{language}")

    def get_neighborhood(self, cafe):
        language = self.get_language()
        return getattr(cafe, f"neighborhood_{language}")

    def get_address(self, cafe):
        language = self.get_language()
        return getattr(cafe, f"address_{language}")

    def get_amenities(self, cafe):
        language = self.get_language()

        relationships = (
            CafeAmenities.objects
            .filter(cafe=cafe)
            .select_related("amenity")
        )

        return [
            getattr(
                relationship.amenity,
                f"name_{language}",
            )
            for relationship in relationships
        ]

    def get_food_categories(self, cafe):
        language = self.get_language()

        relationships = (
            CafeFoodCategories.objects
            .filter(cafe=cafe)
            .select_related("category")
        )

        return [
            getattr(
                relationship.category,
                f"name_{language}",
            )
            for relationship in relationships
        ]

    def get_distance_km(self, cafe):
        user_coordinates = self.context.get(
            "user_coordinates"
        )

        if user_coordinates is None:
            return None

        user_latitude, user_longitude = user_coordinates

        distance = calculate_distance(
            user_latitude,
            user_longitude,
            float(cafe.latitude),
            float(cafe.longitude),
        )

        return round(distance, 2)

    def get_image_urls(self, cafe):
        images = cafe.image_url

        if not isinstance(images, list):
            return []

        request = self.context.get("request")

        urls = [
            image
            for image in images
            if isinstance(image, str) and image.strip()
        ]

        if request is None:
            return urls

        return [
            (
                request.build_absolute_uri(url)
                if url.startswith("/")
                and not url.startswith("//")
                else url
            )
            for url in urls
        ]

    def get_image_url(self, cafe):
        images = self.get_image_urls(cafe)

        return images[0] if images else None

    def get_average_rating(self, cafe):
        rating = getattr(
            cafe,
            "average_rating",
            None,
        )

        if rating is None:
            return None

        return round(float(rating), 2)

    def get_review_count(self, cafe):
        return getattr(
            cafe,
            "review_count",
            0,
        )

    def get_created_by_name(self, cafe):
        if cafe.created_by is None:
            return None

        return cafe.created_by.full_name


class CafeManagementSerializer(CafeSerializer):
    is_active = serializers.BooleanField(
        read_only=True
    )

    created_by_user_id = serializers.IntegerField(
        source="created_by_id",
        read_only=True,
        allow_null=True,
    )

    class Meta(CafeSerializer.Meta):
        fields = CafeSerializer.Meta.fields + [
            "is_active",
            "created_by_user_id",
        ]


class CafeCreateSerializer(serializers.ModelSerializer):
    amenity_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        write_only=True,
        default=list,
    )

    category_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        write_only=True,
        default=list,
    )

    class Meta:
        model = Cafes
        fields = [
            "name_en",
            "name_ka",
            "description_en",
            "description_ka",
            "neighborhood_en",
            "neighborhood_ka",
            "address_en",
            "address_ka",
            "latitude",
            "longitude",
            "price_level",
            "opening_hours",
            "image_url",
            "amenity_ids",
            "category_ids",
        ]

    def validate_price_level(self, value):
        if value not in (1, 2, 3):
            raise serializers.ValidationError(
                "Price level must be 1, 2, or 3."
            )

        return value

    def validate_amenity_ids(self, value):
        existing_ids = set(
            Amenities.objects
            .filter(amenity_id__in=value)
            .values_list(
                "amenity_id",
                flat=True,
            )
        )

        missing_ids = set(value) - existing_ids

        if missing_ids:
            raise serializers.ValidationError(
                f"Invalid amenity IDs: {sorted(missing_ids)}"
            )

        return value

    def validate_category_ids(self, value):
        if len(value) != len(set(value)):
            raise serializers.ValidationError(
                "Duplicate food categories are not allowed."
            )

        existing_ids = set(
            FoodCategories.objects
            .filter(category_id__in=value)
            .values_list(
                "category_id",
                flat=True,
            )
        )

        missing_ids = set(value) - existing_ids

        if missing_ids:
            raise serializers.ValidationError(
                f"Invalid food category IDs: {sorted(missing_ids)}"
            )

        return value

    @transaction.atomic
    def create(self, validated_data):
        amenity_ids = validated_data.pop(
            "amenity_ids",
            [],
        )

        category_ids = validated_data.pop(
            "category_ids",
            [],
        )

        current_time = timezone.now()

        request = self.context.get("request")
        created_by = None

        if request and request.user.is_authenticated:
            created_by = request.user

        cafe = Cafes.objects.create(
            **validated_data,
            is_active=True,
            created_at=current_time,
            updated_at=current_time,
            created_by=created_by,
        )

        for amenity_id in amenity_ids:
            CafeAmenities.objects.create(
                cafe_id=cafe.cafe_id,
                amenity_id=amenity_id,
            )

        for category_id in category_ids:
            CafeFoodCategories.objects.create(
                cafe_id=cafe.cafe_id,
                category_id=category_id,
            )

        return cafe


class CafeUpdateSerializer(CafeCreateSerializer):
    amenity_ids = serializers.ListField(
        child=serializers.IntegerField(),
        required=False,
        write_only=True,
    )

    category_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        write_only=True,
    )

    class Meta:
        model = Cafes
        fields = [
            "name_en",
            "name_ka",
            "description_en",
            "description_ka",
            "neighborhood_en",
            "neighborhood_ka",
            "address_en",
            "address_ka",
            "latitude",
            "longitude",
            "price_level",
            "opening_hours",
            "amenity_ids",
            "category_ids",
        ]

    @transaction.atomic
    def update(self, instance, validated_data):
        amenity_ids = validated_data.pop(
            "amenity_ids",
            None,
        )

        category_ids = validated_data.pop(
            "category_ids",
            None,
        )

        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.updated_at = timezone.now()
        instance.save()

        if amenity_ids is not None:
            CafeAmenities.objects.filter(
                cafe_id=instance.cafe_id
            ).delete()

            for amenity_id in amenity_ids:
                CafeAmenities.objects.create(
                    cafe_id=instance.cafe_id,
                    amenity_id=amenity_id,
                )

        if category_ids is not None:
            CafeFoodCategories.objects.filter(
                cafe_id=instance.cafe_id
            ).delete()

            for category_id in category_ids:
                CafeFoodCategories.objects.create(
                    cafe_id=instance.cafe_id,
                    category_id=category_id,
                )

        return instance