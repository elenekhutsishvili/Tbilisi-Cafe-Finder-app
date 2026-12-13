
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAuthenticatedActiveUser

from .models import Cafes, Review


class CafeReviewsView(APIView):
    """List cafe reviews or submit a new review."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAuthenticatedActiveUser()]

    def get(self, request, cafe_id):
        """Return visible reviews for an active cafe."""

        get_object_or_404(
            Cafes,
            cafe_id=cafe_id,
            is_active=True,
        )

        reviews = list(
            Review.objects.filter(
                cafe_id=cafe_id,
                is_active=True,
            ).order_by("-created_at")
        )

        user_ids = [review.user_id for review in reviews]

        user_details = {
            user.user_id: user
            for user in User.objects.filter(
                user_id__in=user_ids
            )
        }

        def get_reviewer_name(review):
            user = user_details.get(review.user_id)

            if user is None:
                return "Unknown user"

            if not user.is_active or review.is_anonymous:
                return "Anonymous User"

            return user.full_name

        results = [
            {
                "review_id": review.review_id,
                "cafe_id": review.cafe_id,
                "rating": review.rating,
                "review_text": review.review_text,
                "reviewer": get_reviewer_name(review),
                "is_anonymous": review.is_anonymous,
                "is_own_review": (
                    request.user.is_authenticated
                    and review.user_id == request.user.pk
                ),
                "created_at": review.created_at,
            }
            for review in reviews
        ]

        return Response(
            {
                "count": len(results),
                "results": results,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request, cafe_id):
        """Allow an authenticated user to submit a review."""

        get_object_or_404(
            Cafes,
            cafe_id=cafe_id,
            is_active=True,
        )

        rating = request.data.get("rating")
        review_text = request.data.get("review_text", "")
        is_anonymous = request.data.get("is_anonymous", False)

        if type(rating) is not int or not 1 <= rating <= 5:
            return Response(
                {"error": "Rating must be an integer from 1 to 5."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if type(is_anonymous) is not bool:
            return Response(
                {"error": "is_anonymous must be a boolean."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if review_text is None:
            review_text = ""

        if not isinstance(review_text, str):
            return Response(
                {"error": "Review text must be a string."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        review_text = review_text.strip()

        if len(review_text) > 500:
            return Response(
                {"error": "Review cannot exceed 500 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Review.objects.filter(
            user_id=request.user.pk,
            cafe_id=cafe_id,
        ).exists():
            return Response(
                {"error": "You have already reviewed this cafe."},
                status=status.HTTP_409_CONFLICT,
            )

        now = timezone.now()

        try:
            with transaction.atomic():
                review = Review.objects.create(
                    user_id=request.user.pk,
                    cafe_id=cafe_id,
                    rating=rating,
                    review_text=review_text,
                    is_active=True,
                    is_anonymous=is_anonymous,
                    created_at=now,
                    updated_at=now,
                )
        except IntegrityError:
            return Response(
                {
                    "error": (
                        "Could not create review. "
                        "You may have already reviewed this cafe."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            {
                "message": "Review submitted successfully.",
                "review_id": review.review_id,
                "cafe_id": cafe_id,
                "rating": review.rating,
                "review_text": review.review_text,
                "is_anonymous": review.is_anonymous,
            },
            status=status.HTTP_201_CREATED,
        )


class ReviewDetailView(APIView):
    """Allow users to edit or delete their own reviews."""

    permission_classes = [IsAuthenticatedActiveUser]

    def patch(self, request, review_id):
        review = get_object_or_404(
            Review,
            review_id=review_id,
            user_id=request.user.pk,
        )

        allowed_fields = {
            "rating",
            "review_text",
            "is_anonymous",
        }

        submitted_fields = set(request.data.keys())

        if not submitted_fields or not submitted_fields.issubset(
            allowed_fields
        ):
            return Response(
                {
                    "error": (
                        "Only rating, review_text and "
                        "is_anonymous can be updated."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        updated_fields = []

        # Validate and update the rating.
        if "rating" in request.data:
            rating = request.data["rating"]

            if type(rating) is not int or not 1 <= rating <= 5:
                return Response(
                    {
                        "error": (
                            "Rating must be an integer from 1 to 5."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            review.rating = rating
            updated_fields.append("rating")

        # Validate and update the optional comment.
        if "review_text" in request.data:
            review_text = request.data["review_text"]

            if review_text is None:
                review_text = ""

            if not isinstance(review_text, str):
                return Response(
                    {"error": "Review text must be a string."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            review_text = review_text.strip()

            if len(review_text) > 500:
                return Response(
                    {
                        "error": (
                            "Review cannot exceed 500 characters."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            review.review_text = review_text
            updated_fields.append("review_text")

        # Allow users to change their anonymity choice.
        if "is_anonymous" in request.data:
            is_anonymous = request.data["is_anonymous"]

            if type(is_anonymous) is not bool:
                return Response(
                    {
                        "error": (
                            "is_anonymous must be a boolean."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            review.is_anonymous = is_anonymous
            updated_fields.append("is_anonymous")

        review.updated_at = timezone.now()
        updated_fields.append("updated_at")

        review.save(update_fields=updated_fields)

        return Response(
            {
                "message": "Review updated successfully.",
                "review_id": review.review_id,
                "rating": review.rating,
                "review_text": review.review_text,
                "is_anonymous": review.is_anonymous,
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request, review_id):
        review = get_object_or_404(
            Review,
            review_id=review_id,
            user_id=request.user.pk,
        )

        review.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT,
        )
