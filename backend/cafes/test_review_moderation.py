
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.http import Http404
from django.test import SimpleTestCase
from rest_framework.test import APIClient


class ReviewModerationTests(SimpleTestCase):
    URL = "/api/cafes/reviews/123/moderate/"

    def setUp(self):
        self.client = APIClient()

    def authenticate(self, role_id, active=True):
        user = SimpleNamespace(
            is_authenticated=True,
            is_active=active,
            role_id=role_id,
        )
        self.client.force_authenticate(user=user)

    def test_unauthenticated_user_is_blocked(self):
        response = self.client.patch(
            self.URL,
            {"is_active": False},
            format="json",
        )
        self.assertIn(response.status_code, [401, 403])

    def test_regular_user_is_blocked(self):
        self.authenticate(role_id=1)

        response = self.client.patch(
            self.URL,
            {"is_active": False},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_inactive_moderator_is_blocked(self):
        self.authenticate(role_id=3, active=False)

        response = self.client.patch(
            self.URL,
            {"is_active": False},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_moderator_can_hide_review(self, mock_get):
        self.authenticate(role_id=3)
        review = Mock(review_id=123, is_active=True)
        mock_get.return_value = review

        response = self.client.patch(
            self.URL,
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(review.is_active)
        review.save.assert_called_once_with(
            update_fields=["is_active", "updated_at"]
        )

    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_administrator_can_restore_review(self, mock_get):
        self.authenticate(role_id=2)
        review = Mock(review_id=123, is_active=False)
        mock_get.return_value = review

        response = self.client.patch(
            self.URL,
            {"is_active": True},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(review.is_active)
        review.save.assert_called_once_with(
            update_fields=["is_active", "updated_at"]
        )

    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_invalid_input_is_rejected(self, mock_get):
        self.authenticate(role_id=3)
        review = Mock(review_id=123)
        mock_get.return_value = review

        response = self.client.patch(
            self.URL,
            {"is_active": "false"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        review.save.assert_not_called()

    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_nonexistent_review_returns_404(self, mock_get):
        self.authenticate(role_id=3)
        mock_get.side_effect = Http404

        response = self.client.patch(
            self.URL,
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 404)
