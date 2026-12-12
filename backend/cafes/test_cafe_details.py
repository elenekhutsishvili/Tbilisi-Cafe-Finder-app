
from unittest.mock import Mock, patch

from django.http import Http404
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APIClient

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
