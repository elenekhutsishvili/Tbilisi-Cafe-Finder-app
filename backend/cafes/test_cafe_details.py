
from unittest.mock import Mock, patch

from django.http import Http404
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient
from cafes.serializers import CafeSerializer

@override_settings(ALLOWED_HOSTS=["localhost", "testserver"])

class CafeDetailsAPITests(SimpleTestCase):
    URL = "/api/cafes/1/"

    def setUp(self):
        self.client = APIClient(HTTP_HOST="localhost")

    @patch("cafes.views.CafeSerializer")
    @patch("cafes.views.get_object_or_404")
    def test_get_cafe_details_in_english(
        self, mock_get, mock_serializer
    ):
        mock_get.return_value = Mock(cafe_id=1)
        mock_serializer.return_value.data = {
            "cafe_id": 1,
            "name": "Rustaveli Brew",
        }

        response = self.client.get(self.URL + "?lang=en")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["name"],
            "Rustaveli Brew",
        )

    @patch("cafes.views.CafeSerializer")
    @patch("cafes.views.get_object_or_404")
    def test_get_cafe_details_in_georgian(
        self, mock_get, mock_serializer
    ):
        mock_get.return_value = Mock(cafe_id=1)
        mock_serializer.return_value.data = {
            "cafe_id": 1,
            "name": "რუსთაველის ბრიუ",
        }

        response = self.client.get(self.URL + "?lang=ka")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["name"],
            "რუსთაველის ბრიუ",
        )

    def test_invalid_language_returns_400(self):
        response = self.client.get(self.URL + "?lang=fr")

        self.assertEqual(response.status_code, 400)

    @patch("cafes.views.get_object_or_404")
    def test_nonexistent_cafe_returns_404(self, mock_get):
        mock_get.side_effect = Http404

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 404)

    @patch("cafes.views.CafeSerializer")
    @patch("cafes.views.get_object_or_404")
    def test_cafe_images_are_returned(
        self, mock_get, mock_serializer
    ):
        mock_get.return_value = Mock(cafe_id=1)
        mock_serializer.return_value.data = {
            "cafe_id": 1,
            "image_urls": [
                "/static/cafe_images/cafe_1/1-outside.jpg",
                "/static/cafe_images/cafe_1/1-interior.jpg",
                "/static/cafe_images/cafe_1/1-food.jpg",
            ],
        }

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            len(response.data["image_urls"]),
            3,
        )

@override_settings(ALLOWED_HOSTS=["localhost", "testserver"])
class CafeFoodCategorySerializerTests(SimpleTestCase):

    @patch("cafes.serializers.CafeFoodCategories.objects.filter")
    def test_food_categories_in_english(self, mock_filter):
        cafe = Mock(cafe_id=1)

        relationship = Mock()
        relationship.category.name_en = "Georgian"
        relationship.category.name_ka = "ქართული"

        mock_filter.return_value.select_related.return_value = [
            relationship
        ]

        serializer = CafeSerializer(
            context={
                "request": Mock(
                    query_params={"lang": "en"}
                )
            }
        )

        result = serializer.get_food_categories(cafe)

        self.assertEqual(result, ["Georgian"])
        mock_filter.assert_called_once_with(cafe=cafe)

    @patch("cafes.serializers.CafeFoodCategories.objects.filter")
    def test_food_categories_in_georgian(self, mock_filter):
        cafe = Mock(cafe_id=1)

        relationship = Mock()
        relationship.category.name_en = "Georgian"
        relationship.category.name_ka = "ქართული"

        mock_filter.return_value.select_related.return_value = [
            relationship
        ]

        serializer = CafeSerializer(
            context={
                "request": Mock(
                    query_params={"lang": "ka"}
                )
            }
        )

        result = serializer.get_food_categories(cafe)

        self.assertEqual(result, ["ქართული"])

    @patch("cafes.serializers.CafeFoodCategories.objects.filter")
    def test_cafe_without_food_categories(self, mock_filter):
        cafe = Mock(cafe_id=1)

        mock_filter.return_value.select_related.return_value = []

        serializer = CafeSerializer(
            context={
                "request": Mock(
                    query_params={"lang": "en"}
                )
            }
        )

        result = serializer.get_food_categories(cafe)

        self.assertEqual(result, [])

    def test_food_categories_in_serializer_fields(self):
        serializer = CafeSerializer()

        self.assertIn(
            "food_categories",
            serializer.fields,
        )
