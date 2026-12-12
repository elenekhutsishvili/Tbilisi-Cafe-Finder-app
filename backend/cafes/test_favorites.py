
from types import SimpleNamespace
from unittest.mock import ANY, MagicMock, Mock, patch

from django.http import Http404
from django.test import SimpleTestCase
from rest_framework.test import APIClient

from .models import Cafes, Favorite


class FavoritesAPITests(SimpleTestCase):
    URL = "/api/favorites/"

    def setUp(self):
        self.client = APIClient()

    def authenticate(self, user_id=1, active=True):
        self.client.force_authenticate(
            user=SimpleNamespace(
                pk=user_id,
                is_authenticated=True,
                is_active=active,
            )
        )

    def test_unauthenticated_requests_are_blocked(self):
        responses = [
            self.client.get(self.URL),
            self.client.post(
                self.URL, {"cafe_id": 1}, format="json"
            ),
            self.client.delete(self.URL + "1/"),
        ]

        for response in responses:
            self.assertIn(response.status_code, [401, 403])

    def test_inactive_user_is_blocked(self):
        self.authenticate(active=False)

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 403)

    @patch("cafes.favorites_views.CafeSerializer")
    @patch("cafes.favorites_views.Cafes.objects.filter")
    def test_get_favorites_for_current_user(
        self, mock_filter, mock_serializer
    ):
        self.authenticate(user_id=1)

        queryset = MagicMock()
        queryset.count.return_value = 0

        mock_filter.return_value.annotate.return_value.order_by.return_value = (
            queryset
        )
        mock_serializer.return_value.data = []

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
        self.assertEqual(response.data["results"], [])

        mock_filter.assert_called_once_with(
            favorites__user_id=1,
            is_active=True,
        )

    def test_invalid_language_returns_400(self):
        self.authenticate()

        response = self.client.get(
            self.URL + "?lang=invalid"
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_cafe_id_returns_400(self):
        self.authenticate()

        for cafe_id in [None, 0, -1, "1", True]:
            with self.subTest(cafe_id=cafe_id):
                response = self.client.post(
                    self.URL,
                    {"cafe_id": cafe_id},
                    format="json",
                )
                self.assertEqual(response.status_code, 400)

    @patch("cafes.favorites_views.Favorite.objects.get_or_create")
    @patch("cafes.favorites_views.get_object_or_404")
    def test_add_favorite(self, mock_get, mock_create):
        self.authenticate()
        mock_get.return_value = SimpleNamespace(cafe_id=1)
        mock_create.return_value = (Mock(), True)

        response = self.client.post(
            self.URL,
            {"cafe_id": 1},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["created"])

        mock_get.assert_called_once_with(
            Cafes, cafe_id=1, is_active=True
        )
        mock_create.assert_called_once_with(
            user_id=1,
            cafe_id=1,
            defaults={"created_at": ANY},
        )

    @patch("cafes.favorites_views.Favorite.objects.get_or_create")
    @patch("cafes.favorites_views.get_object_or_404")
    def test_duplicate_favorite(self, mock_get, mock_create):
        self.authenticate()
        mock_get.return_value = SimpleNamespace(cafe_id=1)
        mock_create.return_value = (Mock(), False)

        response = self.client.post(
            self.URL,
            {"cafe_id": 1},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["created"])

    @patch("cafes.favorites_views.get_object_or_404")
    def test_nonexistent_cafe_returns_404(self, mock_get):
        self.authenticate()
        mock_get.side_effect = Http404

        response = self.client.post(
            self.URL,
            {"cafe_id": 999999},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    @patch("cafes.favorites_views.get_object_or_404")
    def test_remove_favorite(self, mock_get):
        self.authenticate(user_id=1)
        favorite = Mock()
        mock_get.return_value = favorite

        response = self.client.delete(self.URL + "1/")

        self.assertEqual(response.status_code, 204)

        mock_get.assert_called_once_with(
            Favorite,
            user_id=1,
            cafe_id=1,
        )
        favorite.delete.assert_called_once()

    @patch("cafes.favorites_views.get_object_or_404")
    def test_remove_nonexistent_favorite_returns_404(
        self, mock_get
    ):
        self.authenticate()
        mock_get.side_effect = Http404

        response = self.client.delete(self.URL + "999999/")

        self.assertEqual(response.status_code, 404)
