from unittest.mock import MagicMock, patch

from django.db.models import Q
from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory

from cafes.views import cafe_list


class CombinedFilterTests(SimpleTestCase):
    def setUp(self):
        self.factory = APIRequestFactory()

    def request_cafes(self, params):
        request = self.factory.get("/api/cafes/", params)

        queryset = MagicMock()
        queryset.filter.return_value = queryset
        queryset.annotate.return_value = queryset
        queryset.order_by.return_value = queryset
        queryset.count.return_value = 0

        amenities_queryset = MagicMock()
        amenities_queryset.values.return_value = []

        with (
            patch(
                "cafes.views.Cafes.objects.filter",
                return_value=queryset,
            ),
            patch(
                "cafes.views.CafeAmenities.objects.filter",
                return_value=amenities_queryset,
            ) as amenity_filter,
            patch("cafes.views.CafeSerializer") as serializer,
        ):
            serializer.return_value.data = []
            response = cafe_list(request)

        return response, queryset, amenity_filter

    def test_combines_search_neighborhood_price_and_rating(self):
        response, queryset, _ = self.request_cafes({
            "lang": "en",
            "search": "coffee",
            "neighborhood": "Vake",
            "max_price": "2",
            "min_rating": "4",
        })

        self.assertEqual(response.status_code, 200)

        queryset.filter.assert_any_call(
            price_level__lte=2
        )

        queryset.filter.assert_any_call(
            neighborhood_en__iexact="Vake"
        )

        queryset.filter.assert_any_call(
            average_rating__gte=4.0
        )

        search_calls = [
            call
            for call in queryset.filter.call_args_list
            if call.args and isinstance(call.args[0], Q)
        ]

        self.assertEqual(len(search_calls), 1)
        self.assertEqual(search_calls[0].args[0].connector, "OR")

    def test_combines_multiple_amenities_with_other_filters(self):
        response, queryset, amenity_filter = self.request_cafes({
            "lang": "en",
            "amenities": "wifi,quiet",
            "max_price": "2",
            "min_rating": "4.5",
        })

        self.assertEqual(response.status_code, 200)

        self.assertEqual(amenity_filter.call_count, 2)

        requested_amenities = {
            call.kwargs["amenity__name_en"]
            for call in amenity_filter.call_args_list
        }

        self.assertEqual(
            requested_amenities,
            {"Wi-Fi", "Quiet Atmosphere"},
        )

        amenity_conditions = [
            call
            for call in queryset.filter.call_args_list
            if "cafe_id__in" in call.kwargs
        ]

        self.assertEqual(len(amenity_conditions), 2)

        queryset.filter.assert_any_call(
            price_level__lte=2
        )

        queryset.filter.assert_any_call(
            average_rating__gte=4.5
        )

    
    def test_all_filters_are_applied_together(self):
        response, queryset, amenity_filter = self.request_cafes({
            "lang": "en",
            "search": "coffee",
            "neighborhood": "Vake",
            "max_price": "2",
            "amenities": "wifi,quiet",
            "min_rating": "4.5",
        })

        self.assertEqual(response.status_code, 200)

        queryset.filter.assert_any_call(
            neighborhood_en__iexact="Vake"
        )
        queryset.filter.assert_any_call(
            price_level__lte=2
        )
        queryset.filter.assert_any_call(
            average_rating__gte=4.5
        )

        self.assertEqual(amenity_filter.call_count, 2)

        search_conditions = [
            call.args[0]
            for call in queryset.filter.call_args_list
            if call.args and isinstance(call.args[0], Q)
        ]

        self.assertEqual(len(search_conditions), 1)
        self.assertEqual(search_conditions[0].connector, "OR")

        amenity_conditions = [
            call
            for call in queryset.filter.call_args_list
            if "cafe_id__in" in call.kwargs
        ]

        self.assertEqual(len(amenity_conditions), 2)
