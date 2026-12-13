import { API_BASE_URL } from "../config/api";

const API_URL = `${API_BASE_URL}/cafes`;

async function reviewsRequest(endpoint, options = {}, token = null) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Token ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.detail ||
      "Could not complete the reviews request."
    );
  }

  return data;
}

export function addReview(
  token,
  cafeId,
  rating,
  reviewText,
  isAnonymous = false
) {
  return reviewsRequest(
    `/${cafeId}/reviews/`,
    {
      method: "POST",
      body: JSON.stringify({
        rating: Number(rating),
        review_text: reviewText,
        is_anonymous: isAnonymous,
      }),
    },
    token
  );
}

export function updateReview(token, reviewId, updates) {
  return reviewsRequest(
    `/reviews/${reviewId}/`,
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    },
    token
  );
}

export function getCafeReviews(cafeId, token = null) {
  return reviewsRequest(
    `/${cafeId}/reviews/`,
    { method: "GET" },
    token
  );
}
export function deleteReview(token, reviewId) {
  return reviewsRequest(
    `/reviews/${reviewId}/`,
    { method: "DELETE" },
    token
  );
}

export function getModerationReviews(cafeId, token) {
  return reviewsRequest(
    `/${cafeId}/reviews/moderation/`,
    { method: "GET" },
    token
  );
}

export function moderateReview(token, reviewId, isActive) {
  return reviewsRequest(
    `/reviews/${reviewId}/moderate/`,
    {
      method: "PATCH",
      body: JSON.stringify({
        is_active: isActive,
      }),
    },
    token
  );
}
