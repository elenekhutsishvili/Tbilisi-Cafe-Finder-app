
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";

import {
  getCafeReviews,
  addReview,
  updateReview,
  deleteReview,
  getModerationReviews,
  moderateReview,
} from "../services/reviewsService";

import { getCurrentUser } from "../services/authService";

function getLocalizedValue(cafe, field, language) {
  return (
    cafe[`${field}_${language}`] ||
    cafe[field] ||
    cafe[`${field}_en`] ||
    cafe[`${field}_ka`] ||
    ""
  );
}

function Reviews() {
  const location = useLocation();
  const { t, i18n } = useTranslation();

  const cafe = location.state?.cafe;
  const cafeId = cafe?.id ?? cafe?.cafe_id;

  const language =
    i18n.resolvedLanguage === "ka" ? "ka" : "en";

  const cafeName = cafe
    ? getLocalizedValue(cafe, "name", language)
    : "";

  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState("5");
  const [editComment, setEditComment] = useState("");
  const [editIsAnonymous, setEditIsAnonymous] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [canModerate, setCanModerate] = useState(false);
  const [moderationMode, setModerationMode] = useState(false);
  const [moderationLoading, setModerationLoading] = useState(false);
  useEffect(() => {
    let active = true;

    async function checkModeratorRole() {
      const token = localStorage.getItem("authToken");

      if (!token) {
        setCanModerate(false);
        return;
      }

      try {
        const user = await getCurrentUser(token);

        if (!active) {
          return;
        }

        const roleName = String(user.role || "")
          .trim()
          .toLowerCase();

        setCanModerate(
          roleName === "moderator" ||
          roleName === "administrator"
        );
      } catch {
        if (active) {
          setCanModerate(false);
        }
      }
    }

    checkModeratorRole();

    return () => {
      active = false;
    };
  }, []);


  useEffect(() => {
    if (!cafeId) {
      return;
    }

    let active = true;

    async function loadReviews() {
      setLoading(true);
      setReviewError("");

      try {
        const token = localStorage.getItem("authToken");
        const data = await getCafeReviews(cafeId, token);

        if (active) {
          setReviews(data.results);
        }
      } catch (error) {
        if (active) {
          setReviewError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      active = false;
    };
  }, [cafeId]);

  async function handleSubmit(event) {
    event.preventDefault();

    const token = localStorage.getItem("authToken");

    if (!token) {
      setReviewError(
        t(
          "reviews.loginRequired",
          "You should be logged in to add a review."
        )
      );
      return;
    }

    const reviewText = comment.trim();

    if (reviewText.length > 500) {
      setReviewError(
        "Reviews cannot exceed 500 characters."
      );
      return;
    }

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setReviewError("");
    setReviewSuccess("");

    try {
      await addReview(
        token,
        cafeId,
        Number(rating),
        reviewText,
        isAnonymous
      );

      setReviewSuccess(
        t("reviews.submitSuccess", "Review submitted successfully!")
      );

      const data = moderationMode
        ? await getModerationReviews(cafeId, token)
        : await getCafeReviews(cafeId, token);
      setReviews(data.results);
      setComment("");
      setRating("5");
      setIsAnonymous(false);
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(review) {
    setEditingReviewId(review.review_id);
    setEditRating(String(review.rating));
    setEditComment(review.review_text ?? "");
    setEditIsAnonymous(review.is_anonymous === true);
    setReviewError("");
  }

  function cancelEditing() {
    setEditingReviewId(null);
    setEditRating("5");
    setEditComment("");
    setEditIsAnonymous(false);
    setReviewError("");
  }

  async function handleUpdateReview(reviewId) {
    if (actionLoading) {
      return;
    }

    const token = localStorage.getItem("authToken");
    const reviewText = editComment.trim();

    if (!token) {
      setReviewError(
        t("reviews.loginRequired", "Please log in first.")
      );
      return;
    }

    if (reviewText.length > 500) {
      setReviewError(
        "Review cannot exceed 500 characters."
      );
      return;
    }

    setActionLoading(true);
    setReviewError("");

    try {
      await updateReview(
        token,
        reviewId,
        {
          rating: Number(editRating),
          review_text: reviewText,
          is_anonymous: editIsAnonymous,
        }
      );

      const refreshedReviews = moderationMode
        ? await getModerationReviews(cafeId, token)
        : await getCafeReviews(cafeId, token);

      setReviews(refreshedReviews.results);

      cancelEditing();
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteReview(reviewId) {
    if (actionLoading) {
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token) {
      setReviewError(
        t("reviews.loginRequired", "Please log in first.")
      );
      return;
    }

    if (
      !window.confirm(
        "Are you sure you want to delete this review?"
      )
    ) {
      return;
    }

    setActionLoading(true);
    setReviewError("");

    try {
      await deleteReview(token, reviewId);

      setReviews((previous) =>
        previous.filter(
          (review) => review.review_id !== reviewId
        )
      );

      if (editingReviewId === reviewId) {
        cancelEditing();
      }
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setActionLoading(false);
    }
  }


  async function toggleModerationMode() {
    if (moderationLoading || actionLoading || submitting) {
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token || !canModerate) {
      return;
    }

    setModerationLoading(true);
    setReviewError("");

    try {
      const data = moderationMode
        ? await getCafeReviews(cafeId, token)
        : await getModerationReviews(cafeId, token);

      setReviews(data.results);
      setModerationMode(!moderationMode);
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setModerationLoading(false);
    }
  }


  async function handleModerateReview(reviewId, isActive) {
    if (
      moderationLoading ||
      actionLoading ||
      submitting ||
      !canModerate ||
      !moderationMode
    ) {
      return;
    }
    const token = localStorage.getItem("authToken");

    if (!token) {
      return;
    }

    setModerationLoading(true);
    setReviewError("");

    try {
      const updated = await moderateReview(
        token,
        reviewId,
        isActive
      );

      setReviews((previous) =>
        previous.map((review) =>
          review.review_id === reviewId
            ? {
              ...review,
              is_active: updated.is_active,
            }
            : review
        )
      );
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setModerationLoading(false);
    }
  }

  if (!cafe) {
    return (
      <main className="reviews-page">
        <h1>{t("reviews.cafeNotFound")}</h1>

        <Link to="/cafe" className="back-button">
          {t("reviews.backToBrowsing")}
        </Link>
      </main>
    );
  }

  return (
    <main className="reviews-page">
      <section className="reviews-card">
        <h1>{cafeName}</h1>

        <h2>{t("reviews.title")}</h2>

        {canModerate && (
          <div className="review-mode-actions">
  <button
    className="review-mode-button"
              type="button"
              onClick={toggleModerationMode}
              disabled={moderationLoading || actionLoading || submitting}
            >
              {moderationLoading
                ? t("reviews.loading", "Loading...")
                : moderationMode
                  ? t("reviews.backToPublic", "Back to Public Reviews")
                  : t("reviews.manageReviews", "Manage Reviews")}
            </button>
          </div>
        )}


        {loading && <p>Loading reviews...</p>}

        {reviewError && (
          <p role="alert" className="review-error">
            {reviewError}
          </p>
        )}

        {reviewSuccess && (
          <p role="status" className="review-success">
            {reviewSuccess}
          </p>
        )}

        {!loading && !reviewError && reviews.length === 0 && (
          <p className="no-reviews">
            {t("reviews.noReviews")}
          </p>
        )}

        {!loading && reviews.length > 0 && (
          <div className="reviews-list">
            {reviews.map((review) => (
              <article
                className="review-item"
                key={review.review_id}
              >
                {editingReviewId === review.review_id ? (
                  <div className="review-form">
                    <label htmlFor={`edit-rating-${review.review_id}`}>
                      {t("reviews.rating")}
                    </label>

                    <select
                      id={`edit-rating-${review.review_id}`}
                      value={editRating}
                      onChange={(event) =>
                        setEditRating(event.target.value)
                      }
                      disabled={actionLoading}
                    >
                      <option value="5">★★★★★ - 5</option>
                      <option value="4">★★★★☆ - 4</option>
                      <option value="3">★★★☆☆ - 3</option>
                      <option value="2">★★☆☆☆ - 2</option>
                      <option value="1">★☆☆☆☆ - 1</option>
                    </select>

                    <label htmlFor={`edit-comment-${review.review_id}`}>
                      {t("reviews.yourReview")}
                    </label>

                    <textarea
                      id={`edit-comment-${review.review_id}`}
                      value={editComment}
                      onChange={(event) =>
                        setEditComment(event.target.value)
                      }
                      rows="5"
                      maxLength={500}
                      disabled={actionLoading}
                    />

                    <small>{editComment.length}/500</small>
                    <label
                      htmlFor={`edit-anonymous-${review.review_id}`}
                      className="review-anonymous-option"
                    >
                      <input
                        type="checkbox"
                        id={`edit-anonymous-${review.review_id}`}
                        checked={editIsAnonymous}
                        onChange={(event) =>
                          setEditIsAnonymous(event.target.checked)
                        }
                        disabled={actionLoading}
                      />
                      {t("reviews.postAnonymously", "Post anonymously")}
                    </label>

                    <div className="review-actions">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateReview(review.review_id)
                        }
                        disabled={actionLoading}
                      >
                        {t("reviews.save", "Save")}
                      </button>

                      <button
                        type="button"
                        onClick={cancelEditing}
                        disabled={actionLoading}
                      >
                        {t("reviews.cancel", "Cancel")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </p>

                    <p>{review.review_text}</p>

                    <small>
                      {t("reviews.postedBy")}{" "}
                      {review.reviewer === "Anonymous User"
                        ? t("reviews.anonymous", "Anonymous User")
                        : review.reviewer}
                    </small>

                    {review.is_own_review && (
                      <div className="review-actions">
                        <button
                          type="button"
                          onClick={() => startEditing(review)}
                          disabled={actionLoading}
                        >
                          {t("reviews.edit", "Edit")}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteReview(review.review_id)
                          }
                          disabled={actionLoading}
                        >
                          {t("reviews.delete", "Delete")}
                        </button>
                      </div>
                    )}
                    {canModerate && moderationMode && (
                      <div className="review-moderation-actions">
                        <p className="review-status">
                          {review.is_active
                            ? t("reviews.visible", "Visible")
                            : t("reviews.hidden", "Hidden")}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            handleModerateReview(
                              review.review_id,
                              !review.is_active
                            )
                          }
                          disabled={moderationLoading || actionLoading || submitting}
                        >
                          {review.is_active
                            ? t("reviews.hide", "Hide Review")
                            : t("reviews.restore", "Restore Review")}
                        </button>
                      </div>
                    )}

                  </>
                )}
              </article>
            ))}
          </div>
        )}
        {editingReviewId === null && (
          <form
            className="review-form"
            onSubmit={handleSubmit}
          >
            <h3>{t("reviews.addReview")}</h3>

            <label htmlFor="rating">
              {t("reviews.rating")}
            </label>

            <select
              id="rating"
              value={rating}
              onChange={(event) =>
                setRating(event.target.value)
              }
              disabled={submitting}
            >
              <option value="5">★★★★★ - 5</option>
              <option value="4">★★★★☆ - 4</option>
              <option value="3">★★★☆☆ - 3</option>
              <option value="2">★★☆☆☆ - 2</option>
              <option value="1">★☆☆☆☆ - 1</option>
            </select>

            <label htmlFor="comment">
              {t("reviews.yourReview")}
            </label>

            <textarea
              id="comment"
              value={comment}
              onChange={(event) =>
                setComment(event.target.value)
              }
              placeholder={t("reviews.placeholder")}
              rows="5"
              maxLength={500}
              disabled={submitting}
            />

            <small>{comment.length}/500</small>
            <label
              htmlFor="post-anonymous"
              className="review-anonymous-option"
            >
              <input
                type="checkbox"
                id="post-anonymous"
                checked={isAnonymous}
                onChange={(event) =>
                  setIsAnonymous(event.target.checked)
                }
                disabled={submitting}
              />
              {t("reviews.postAnonymously", "Post anonymously")}
            </label>

            <button
              type="submit"
              className="submit-review-button"
              disabled={submitting}
            >
              {submitting
                ? t("reviews.submitting", "Submitting...")
                : t("reviews.submit")}
            </button>
          </form>)}
      </section>
    </main>
  );
}

export default Reviews;
