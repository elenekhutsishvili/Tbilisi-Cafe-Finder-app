
from contextlib import nullcontext
from types import SimpleNamespace
from unittest.mock import Mock, patch

from django.http import Http404
from django.test import SimpleTestCase
from rest_framework.test import APIClient


class ReviewsAPITests(SimpleTestCase):
    LIST_URL = "/api/cafes/1/reviews/"
    DETAIL_URL = "/api/cafes/reviews/1/"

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

    @patch("cafes.reviews_views.User.objects.filter")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_public_can_view_reviews(
        self, mock_get, mock_filter, mock_users
    ):
        mock_filter.return_value.order_by.return_value = []
        mock_users.return_value.values_list.return_value = []

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 0)
        mock_filter.assert_called_once_with(
            cafe_id=1,
            is_active=True,
        )

    def test_unauthenticated_user_cannot_post(self):
        response = self.client.post(
            self.LIST_URL,
            {"rating": 5, "review_text": "Great cafe!"},
            format="json",
        )

        self.assertIn(response.status_code, [401, 403])

    def test_inactive_user_cannot_post(self):
        self.authenticate(active=False)

        response = self.client.post(
            self.LIST_URL,
            {"rating": 5, "review_text": "Great cafe!"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    @patch("cafes.reviews_views.get_object_or_404")
    def test_invalid_rating_returns_400(self, mock_get):
        self.authenticate()

        for rating in [0, 6, "5", True]:
            with self.subTest(rating=rating):
                response = self.client.post(
                    self.LIST_URL,
                    {
                        "rating": rating,
                        "review_text": "Good coffee!",
                    },
                    format="json",
                )
                self.assertEqual(response.status_code, 400)


    @patch("cafes.reviews_views.get_object_or_404")
    def test_invalid_review_text_returns_400(self, mock_get):
        self.authenticate()

        for text in ["x" * 501, 123, ["invalid"]]:
            with self.subTest(text=text):
                response = self.client.post(
                    self.LIST_URL,
                    {"rating": 5, "review_text": text},
                    format="json",
                )

                self.assertEqual(response.status_code, 400)


    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_duplicate_review_returns_409(
        self, mock_get, mock_filter
    ):
        self.authenticate()
        mock_filter.return_value.exists.return_value = True

        response = self.client.post(
            self.LIST_URL,
            {"rating": 5, "review_text": "Great cafe!"},
            format="json",
        )

        self.assertEqual(response.status_code, 409)

    @patch("cafes.reviews_views.transaction.atomic")
    @patch("cafes.reviews_views.Review.objects.create")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_create_review(
        self, mock_get, mock_filter, mock_create, mock_atomic
    ):
        self.authenticate()
        mock_atomic.return_value = nullcontext()
        mock_filter.return_value.exists.return_value = False
        mock_create.return_value = Mock(
            review_id=1,
            rating=5,
            review_text="Great cafe!",
            is_anonymous=False,
        )

        response = self.client.post(
            self.LIST_URL,
            {"rating": 5, "review_text": "Great cafe!"},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["review_id"], 1)
        mock_create.assert_called_once()

    @patch("cafes.reviews_views.transaction.atomic")
    @patch("cafes.reviews_views.Review.objects.create")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_create_rating_without_comment(
        self, mock_get, mock_filter, mock_create, mock_atomic
    ):
        self.authenticate()
        mock_atomic.return_value = nullcontext()
        mock_filter.return_value.exists.return_value = False
        mock_create.return_value = Mock(
            review_id=2,
            rating=5,
            review_text="",
            is_anonymous=False,
        )

        response = self.client.post(
            self.LIST_URL,
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["review_text"], "")
        self.assertEqual(
            mock_create.call_args.kwargs["review_text"],
            "",
        )

    @patch("cafes.reviews_views.transaction.atomic")
    @patch("cafes.reviews_views.Review.objects.create")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_create_rating_with_empty_comment(
        self, mock_get, mock_filter, mock_create, mock_atomic
    ):
        self.authenticate()
        mock_atomic.return_value = nullcontext()
        mock_filter.return_value.exists.return_value = False
        mock_create.return_value = Mock(
            review_id=3,
            rating=4,
            review_text="",
            is_anonymous=False,
        )

        response = self.client.post(
            self.LIST_URL,
            {"rating": 4, "review_text": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            mock_create.call_args.kwargs["review_text"],
            "",
        )

    @patch("cafes.reviews_views.get_object_or_404")
    def test_user_can_edit_own_review(self, mock_get):
        self.authenticate()
        review = Mock(
            review_id=1,
            rating=5,
            review_text="Original review",
            is_anonymous=False,
        )
        mock_get.return_value = review

        response = self.client.patch(
            self.DETAIL_URL,
            {"rating": 4, "review_text": "Updated review"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(review.rating, 4)
        self.assertEqual(review.review_text, "Updated review")
        review.save.assert_called_once()
        mock_get.assert_called_once_with(
            review.__class__ if False else
            __import__("cafes.models", fromlist=["Review"]).Review,
            review_id=1,
            user_id=1,
        )

    @patch("cafes.reviews_views.get_object_or_404")
    def test_user_can_remove_review_comment(self, mock_get):
        self.authenticate()

        review = Mock(
            review_id=1,
            rating=5,
            review_text="Original review",
            is_anonymous=False,
        )
        mock_get.return_value = review

        response = self.client.patch(
            self.DETAIL_URL,
            {
                "rating": 4,
                "review_text": "",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(review.rating, 4)
        self.assertEqual(review.review_text, "")
        review.save.assert_called_once_with(
            update_fields=[
                "rating",
                "review_text",
                "updated_at",
            ]
        )

    @patch("cafes.reviews_views.get_object_or_404")
    def test_user_cannot_change_moderation_status(self, mock_get):
        self.authenticate()
        review = Mock(review_id=1)
        mock_get.return_value = review

        response = self.client.patch(
            self.DETAIL_URL,
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        review.save.assert_not_called()

    @patch("cafes.reviews_views.get_object_or_404")
    def test_other_user_cannot_edit_review(self, mock_get):
        self.authenticate(user_id=2)
        mock_get.side_effect = Http404

        response = self.client.patch(
            self.DETAIL_URL,
            {"rating": 1},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    @patch("cafes.reviews_views.get_object_or_404")
    def test_user_can_delete_own_review(self, mock_get):
        self.authenticate()
        review = Mock()
        mock_get.return_value = review

        response = self.client.delete(self.DETAIL_URL)

        self.assertEqual(response.status_code, 204)
        review.delete.assert_called_once()

    @patch("cafes.reviews_views.get_object_or_404")
    def test_other_user_cannot_delete_review(self, mock_get):
        self.authenticate(user_id=2)
        mock_get.side_effect = Http404

        response = self.client.delete(self.DETAIL_URL)

        self.assertEqual(response.status_code, 404)

    @patch("cafes.reviews_views.User.objects.filter")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_review_ownership_flag(
        self, mock_get, mock_filter, mock_users
    ):
        review = SimpleNamespace(
            review_id=1,
            cafe_id=1,
            user_id=1,
            rating=5,
            review_text="Great coffee!",
            is_anonymous=False,
            created_at=None,
        )

        mock_filter.return_value.order_by.return_value = [
            review
        ]

        mock_users.return_value = [
            SimpleNamespace(
                  user_id=1,
                  full_name="Test User",
                  is_active=True,
      )
    ]
        # The review owner should see True.
        self.authenticate(user_id=1)

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            response.data["results"][0]["is_own_review"]
        )

        # Another user should see False.
        self.authenticate(user_id=2)

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            response.data["results"][0]["is_own_review"]
        )

        # An unauthenticated visitor should see False.
        anonymous_client = APIClient()

        response = anonymous_client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            response.data["results"][0]["is_own_review"]
        )

    @patch("cafes.reviews_views.User.objects.filter")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_anonymous_review_hides_username(
        self, mock_get, mock_filter, mock_users
    ):
        review = SimpleNamespace(
            review_id=1,
            cafe_id=1,
            user_id=1,
            rating=5,
            review_text="Great coffee!",
            is_anonymous=True,
            created_at=None,
        )

        mock_filter.return_value.order_by.return_value = [review]
        mock_users.return_value = [
            SimpleNamespace(
                user_id=1,
                full_name="Test User",
                is_active=True,
            )
        ]

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["results"][0]["reviewer"],
            "Anonymous User",
        )
        self.assertTrue(
            response.data["results"][0]["is_anonymous"]
        )

    @patch("cafes.reviews_views.User.objects.filter")
    @patch("cafes.reviews_views.Review.objects.filter")
    @patch("cafes.reviews_views.get_object_or_404")
    def test_inactive_user_review_is_anonymous(
        self, mock_get, mock_filter, mock_users
    ):
        review = SimpleNamespace(
            review_id=1,
            cafe_id=1,
            user_id=1,
            rating=4,
            review_text="Nice cafe!",
            is_anonymous=False,
            created_at=None,
        )

        mock_filter.return_value.order_by.return_value = [review]

        user = SimpleNamespace(
            user_id=1,
            full_name="Test User",
            is_active=False,
        )
        mock_users.return_value = [user]

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["results"][0]["reviewer"],
            "Anonymous User",
        )

        # Reactivating the user restores their public name.
        user.is_active = True

        response = self.client.get(self.LIST_URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["results"][0]["reviewer"],
            "Test User",
        )
