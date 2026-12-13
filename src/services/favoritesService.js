import { API_BASE_URL } from "../config/api";

const API_URL = `${API_BASE_URL}/favorites`;

async function favoritesRequest(endpoint, token, options = {}) {
  if (!token) {
    throw new Error("You must be logged in to manage favorites.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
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
      "Could not complete the favorites request."
    );
  }

  return data;
}

export function getFavorites(token, language = "en") {
  return favoritesRequest(
    `/?lang=${encodeURIComponent(language)}`,
    token,
    { method: "GET" }
  );
}

export function addFavorite(token, cafeId) {
  return favoritesRequest("/", token, {
    method: "POST",
    body: JSON.stringify({
      cafe_id: cafeId,
    }),
  });
}

export function removeFavorite(token, cafeId) {
  return favoritesRequest(`/${cafeId}/`, token, {
    method: "DELETE",
  });
}
