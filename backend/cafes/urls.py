from django.urls import path

from . import views
from .image_views import (
    upload_cafe_images,
    delete_cafe_image,
    set_primary_cafe_image,
)
from .review_moderation_views import (
    moderate_review,
    moderation_reviews_list,
)
from .reviews_views import CafeReviewsView, ReviewDetailView
from .food_categories_views import food_categories_list
from .amenities_views import amenities_list

urlpatterns = [
    path(
        "create/",
        views.cafe_create,
        name="cafe-create",
    ),
    path(
        "",
        views.cafe_list,
        name="cafe-list",
    ),
    path(
        "neighborhoods/",
        views.neighborhood_list,
        name="neighborhood-list",
    ),
    path(
        "<int:cafe_id>/images/",
        upload_cafe_images,
        name="cafe-image-upload",
    ),
    path(
        "<int:cafe_id>/images/delete/",
        delete_cafe_image,
        name="cafe-image-delete",
    ),
    path(
        "<int:cafe_id>/images/primary/",
        set_primary_cafe_image,
        name="cafe-image-primary",
    ),
    path(
        "reviews/<int:review_id>/moderate/",
        moderate_review,
        name="review-moderate",
    ),
    path(
        "<int:cafe_id>/reviews/moderation/",
        moderation_reviews_list,
        name="moderation-reviews-list",
    ),
    path(
        "<int:cafe_id>/reviews/",
        CafeReviewsView.as_view(),
        name="cafe-reviews",
    ),
    path(
        "reviews/<int:review_id>/",
        ReviewDetailView.as_view(),
        name="review-detail",
    ),
        path(
        "food-categories/",
        food_categories_list,
        name="food-categories-list",
    ),
    path(
        "amenities/",
        amenities_list,
        name="amenities-list",
    ),
    path(
        "management/",
        views.cafe_management_list,
        name="cafe-management-list",
    ),
    path(
        "<int:cafe_id>/",
        views.cafe_detail,
        name="cafe-detail",
    ),
    path(
        "<int:cafe_id>/update/",
        views.cafe_update,
        name="cafe-update",
    ),
    path(
        "<int:cafe_id>/deactivate/",
        views.deactivate_cafe,
        name="cafe-deactivate",
    ),
    path(
        "<int:cafe_id>/reactivate/",
        views.reactivate_cafe,
        name="cafe-reactivate",
    ),
]
