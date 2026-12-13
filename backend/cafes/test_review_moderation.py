
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.http import Http404
from django.test import SimpleTestCase
from rest_framework.test import APIClient


class ReviewModerationTests(SimpleTestCase):
    URL = "/api/cafes/reviews/123/moderate/"

    def setUp(self):
        self.client = APIClient()

    def authenticate(self, role_id, active=True, user_id=1):
        user = SimpleNamespace(
            pk=user_id,
            user_id=user_id,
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
        mock_get.return_value = SimpleNamespace(
            cafe_id=1,
            created_by_id=1,
    )
        review = Mock(review_id=123, is_active=True)
        review.cafe.created_by_id = 1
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
        review.cafe.created_by_id = 1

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

class ModerationReviewsListTests(SimpleTestCase):
    URL = "/api/cafes/1/reviews/moderation/"

    def setUp(self):
        self.client = APIClient()

    def authenticate(self, role_id, active=True, user_id=1):
        user = SimpleNamespace(
            pk=user_id,
            user_id=user_id,
            is_authenticated=True,
            is_active=active,
            role_id=role_id,
        )
        self.client.force_authenticate(user=user)

    def test_guest_cannot_view_moderation_list(self):
        response = self.client.get(self.URL)
        self.assertIn(response.status_code, [401, 403])

    def test_regular_user_cannot_view_moderation_list(self):
        self.authenticate(role_id=1)

        response = self.client.get(self.URL)
        self.assertEqual(response.status_code, 403)

    def test_inactive_moderator_cannot_view_list(self):
        self.authenticate(role_id=3, active=False)

        response = self.client.get(self.URL)
        self.assertEqual(response.status_code, 403)

    @patch("cafes.review_moderation_views.User.objects.filter")
    @patch("cafes.review_moderation_views.Review.objects.filter")
    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_moderator_can_view_active_and_hidden_reviews(
        self, mock_get, mock_filter, mock_users
    ):
        self.authenticate(role_id=3)
        mock_get.return_value = SimpleNamespace(
            cafe_id=1,
            created_by_id=1,
       )

        active_review = SimpleNamespace(
            review_id=1,
            cafe_id=1,
            user_id=10,
            rating=5,
            review_text="Great coffee!",
            is_active=True,
            is_anonymous=False,
            created_at=None,
        )

        hidden_review = SimpleNamespace(
            review_id=2,
            cafe_id=1,
            user_id=11,
            rating=1,
            review_text="Hidden review",
            is_active=False,
            is_anonymous=False,
            created_at=None,
        )

        mock_filter.return_value.order_by.return_value = [
            active_review,
            hidden_review,
        ]

        mock_users.return_value = [
         SimpleNamespace(
        user_id=10,
        full_name="User One",
        is_active=True,
    ),
    SimpleNamespace(
        user_id=11,
        full_name="User Two",
        is_active=True,
    ),
]
        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)
        self.assertTrue(response.data["results"][0]["is_active"])
        self.assertFalse(response.data["results"][1]["is_active"])

        mock_filter.assert_called_once_with(cafe_id=1)

    @patch("cafes.review_moderation_views.User.objects.filter")
    @patch("cafes.review_moderation_views.Review.objects.filter")
    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_administrator_can_view_moderation_list(
        self, mock_get, mock_filter, mock_users
    ):
        self.authenticate(role_id=2)

        mock_filter.return_value.order_by.return_value = []
        mock_users.return_value.values_list.return_value = []

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)

    @patch("cafes.review_moderation_views.get_object_or_404")
    def test_nonexistent_cafe_returns_404(self, mock_get):
        self.authenticate(role_id=3)
        mock_get.side_effect = Http404

        response = self.client.get(self.URL)

        self.assertEqual(response.status_code, 404)
