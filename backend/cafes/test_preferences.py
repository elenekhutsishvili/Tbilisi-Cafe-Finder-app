from cafes.recommendation_views import recommendation_list
from cafes.models import UserPreferences
from types import SimpleNamespace
from unittest.mock import patch

from rest_framework.test import force_authenticate
from django.test import SimpleTestCase
from rest_framework.test import APIRequestFactory

from cafes.preferences_views import (
    PreferenceSerializer,
    PreferencesView,
    serialize_saved_preferences,
)


class PreferenceValidationTests(SimpleTestCase):

    def setUp(self):
        self.valid_data = {
            "max_price_level": 2,
            "max_distance_km": 3,
            "preferred_food_category_id": None,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
                "laptop_friendly": "no_preference",
                "outdoor_seating": "preferred",
                "pet_friendly": "no_preference",
            },
        }

    def test_valid_preferences(self):
        serializer = PreferenceSerializer(data=self.valid_data)

        self.assertTrue(serializer.is_valid())

    def test_rejects_invalid_price(self):
        self.valid_data["max_price_level"] = 9

        serializer = PreferenceSerializer(data=self.valid_data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("max_price_level", serializer.errors)

    def test_rejects_invalid_distance(self):
        self.valid_data["max_distance_km"] = 10

        serializer = PreferenceSerializer(data=self.valid_data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("max_distance_km", serializer.errors)

    def test_rejects_unknown_amenity(self):
        self.valid_data["amenities"]["parking"] = "required"

        serializer = PreferenceSerializer(data=self.valid_data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("amenities", serializer.errors)

    def test_rejects_invalid_amenity_selection(self):
        self.valid_data["amenities"]["wifi"] = "sometimes"

        serializer = PreferenceSerializer(data=self.valid_data)

        self.assertFalse(serializer.is_valid())
        self.assertIn("amenities", serializer.errors)


class PreferenceAccessTests(SimpleTestCase):

    def setUp(self):
        self.factory = APIRequestFactory()

    def test_get_requires_authentication(self):
        request = self.factory.get("/api/preferences/")
        response = PreferencesView.as_view()(request)

        self.assertIn(response.status_code, (401, 403))

    def test_put_requires_authentication(self):
        request = self.factory.put(
            "/api/preferences/",
            {},
            format="json",
        )
        response = PreferencesView.as_view()(request)

        self.assertIn(response.status_code, (401, 403))


class PreferenceDefaultTests(SimpleTestCase):

    def test_default_preferences_when_nothing_saved(self):
        result = serialize_saved_preferences(None)

        self.assertIsNone(result["max_price_level"])
        self.assertIsNone(result["max_distance_km"])
        self.assertIsNone(result["preferred_food_category_id"])
        self.assertIsNone(result["updated_at"])

        self.assertEqual(len(result["amenities"]), 5)

        for selection in result["amenities"].values():
            self.assertEqual(selection, "no_preference")

class PreferenceReadTests(SimpleTestCase):

    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = SimpleNamespace(
            pk=1,
            is_authenticated=True,
        )

    @patch("cafes.preferences_views.serialize_saved_preferences")
    @patch("cafes.preferences_views.UserPreferences.objects.filter")
    def test_get_returns_saved_preferences(
        self,
        mock_filter,
        mock_serialize,
    ):
        # Simulate preferences already saved in the database.
        saved_preference = object()
        mock_filter.return_value.first.return_value = (
            saved_preference
        )

        expected_data = {
            "max_price_level": 2,
            "max_distance_km": 3,
            "preferred_food_category_id": 4,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
                "laptop_friendly": "no_preference",
                "outdoor_seating": "preferred",
                "pet_friendly": "no_preference",
            },
            "updated_at": None,
        }

        mock_serialize.return_value = expected_data

        # Simulate an authenticated GET request.
        request = self.factory.get("/api/preferences/")
        force_authenticate(request, user=self.user)

        response = PreferencesView.as_view()(request)

        # Check the response.
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, expected_data)

        # Check that only this user's preferences are queried.
        mock_filter.assert_called_once_with(user=self.user)
        mock_serialize.assert_called_once_with(
            saved_preference
        )

class PreferenceWriteTests(SimpleTestCase):

    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = SimpleNamespace(
            pk=1,
            is_authenticated=True,
        )

    def test_put_saves_preferences_and_amenities(self):
        data = {
            "max_price_level": 2,
            "max_distance_km": 3,
            "preferred_food_category_id": None,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
                "laptop_friendly": "no_preference",
                "outdoor_seating": "preferred",
                "pet_friendly": "no_preference",
            },
        }

        saved_preference = UserPreferences(user_id=1)

        with (
            patch(
                "cafes.preferences_views.Amenities.objects.filter"
            ) as mock_amenities,
            patch(
                "cafes.preferences_views.UserPreferences.objects.update_or_create"
            ) as mock_save,
            patch(
                "cafes.preferences_views.PreferenceAmenities.objects.filter"
            ) as mock_filter,
            patch(
                "cafes.preferences_views.PreferenceAmenities.objects.bulk_create"
            ) as mock_bulk_create,
            patch(
                "cafes.preferences_views.serialize_saved_preferences",
                return_value=data,
            ),
            patch("cafes.preferences_views.transaction.atomic"),
        ):
            mock_amenities.return_value.values_list.return_value = [
                ("Wi-Fi", 1),
                ("Quiet Atmosphere", 2),
                ("Laptop Friendly", 3),
                ("Outdoor Seating", 4),
                ("Pet Friendly", 5),
            ]

            mock_save.return_value = (saved_preference, True)

            request = self.factory.put(
                "/api/preferences/",
                data,
                format="json",
            )
            force_authenticate(request, user=self.user)

            response = PreferencesView.as_view()(request)

            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.data, data)

            mock_save.assert_called_once()
            mock_filter.assert_called_once_with(
                user=saved_preference
            )
            mock_filter.return_value.delete.assert_called_once()

            mock_bulk_create.assert_called_once()
            saved_amenities = mock_bulk_create.call_args.args[0]

            self.assertEqual(len(saved_amenities), 5)

            selections = {
                item.amenity_id: item.selection
                for item in saved_amenities
            }

            self.assertEqual(selections[1], "required")
            self.assertEqual(selections[2], "preferred")
            self.assertEqual(selections[3], "no_preference")
            self.assertEqual(selections[4], "preferred")
            self.assertEqual(selections[5], "no_preference")

class SavedRecommendationTests(SimpleTestCase):

    def setUp(self):
        self.factory = APIRequestFactory()
        self.user = SimpleNamespace(
            pk=1,
            is_authenticated=True,
        )

    @patch("cafes.recommendation_views.recommend_cafes")
    @patch("cafes.recommendation_views.get_cafes_for_recommendations")
    @patch("cafes.recommendation_views.serialize_saved_preferences")
    @patch("cafes.recommendation_views.UserPreferences.objects.filter")
    def test_get_uses_saved_preferences_and_gps(
        self,
        mock_filter,
        mock_serialize,
        mock_get_cafes,
        mock_recommend,
    ):
        saved_preference = object()
        mock_filter.return_value.first.return_value = saved_preference

        saved_data = {
            "max_price_level": 2,
            "max_distance_km": 3,
            "preferred_food_category_id": 4,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
                "laptop_friendly": "no_preference",
                "outdoor_seating": "preferred",
                "pet_friendly": "no_preference",
            },
            "updated_at": None,
        }

        mock_serialize.return_value = saved_data
        mock_get_cafes.return_value = []

        mock_recommend.return_value = [
            {
                "cafe_id": 2,
                "name": "Vake Corner",
                "match_percentage": 100.0,
                "explanations": [],
            }
        ]

        request = self.factory.get(
            "/api/recommendations/",
            {"lat": "41.7105", "lng": "44.7649"},
        )
        force_authenticate(request, user=self.user)

        response = recommendation_list(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        mock_filter.assert_called_once_with(user=self.user)
        mock_serialize.assert_called_once_with(saved_preference)

        mock_get_cafes.assert_called_once_with(
            user_lat=41.7105,
            user_lon=44.7649,
            language="en",
        )

        expected_preferences = {
            "max_price_level": 2,
            "max_distance_km": 3,
            "preferred_food_category_id": 4,
            "amenities": saved_data["amenities"],
        }

        mock_recommend.assert_called_once_with(
            expected_preferences,
            [],
            language="en",
        )
        
    @patch("cafes.recommendation_views.recommend_cafes")
    @patch("cafes.recommendation_views.get_cafes_for_recommendations")
    @patch("cafes.recommendation_views.UserPreferences.objects.filter")
    def test_get_uses_defaults_when_nothing_saved(
        self,
        mock_filter,
        mock_get_cafes,
        mock_recommend,
    ):
        # User has not saved any preferences.
        mock_filter.return_value.first.return_value = None
        mock_get_cafes.return_value = []
        mock_recommend.return_value = []

        request = self.factory.get("/api/recommendations/")
        force_authenticate(request, user=self.user)

        response = recommendation_list(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)

        expected_defaults = {
            "max_price_level": 2,
            "max_distance_km": None,
            "amenities": {
                "wifi": "required",
                "quiet": "preferred",
            },
            "preferred_food_category_id": None,
        }

        mock_filter.assert_called_once_with(user=self.user)

        mock_recommend.assert_called_once_with(
            expected_defaults,
            [],
            language="en",
        )

        mock_get_cafes.assert_called_once_with(
            user_lat=None,
            user_lon=None,
            language="en",
        )
