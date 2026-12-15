import { API_BASE_URL } from "../config/api";

const API_URL = `${API_BASE_URL}/preferences/`;

async function preferencesRequest(token, options = {}) {
  const response = await fetch(API_URL, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Token ${token}`,
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.error ||
      "Could not complete the preferences request."
    );
  }

  return data;
}

// Retrieve the logged-in user's saved preferences.
export function getSavedPreferences(token) {
  return preferencesRequest(token, {
    method: "GET",
  });
}

// Create or update the logged-in user's preferences.
export function savePreferences(token, preferences) {
  return preferencesRequest(token, {
    method: "PUT",
    body: JSON.stringify(preferences),
  });
}
