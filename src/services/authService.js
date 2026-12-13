import { API_BASE_URL } from "../config/api";

const API_URL = `${API_BASE_URL}/auth`;

async function sendRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Something went wrong."
    );
  }

  return data;
}

export function registerUser(userData) {
  return sendRequest("/register/", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export function loginUser(credentials) {
  return sendRequest("/login/", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function logoutUser(token) {
  return sendRequest("/logout/", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
  });
}

export function getCurrentUser(token) {
  return sendRequest("/me/", {
    method: "GET",
    headers: {
      Authorization: `Token ${token}`,
    },
  });
}

export function getModeratorRequest(token) {
  return sendRequest("/moderator-request/", {
    method: "GET",
    headers: {
      Authorization: `Token ${token}`,
    },
  });
}

export function submitModeratorRequest(token, reason) {
  return sendRequest("/moderator-request/", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({ reason }),
  });
}

export function getModeratorRequests(token) {
  return sendRequest(
    "/admin/moderator-requests/",
    {
      method: "GET",
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );
}

export function reviewModeratorRequest(
  token,
  requestId,
  decision
) {
  return sendRequest(
    `/admin/moderator-requests/${requestId}/review/`,
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({ decision }),
    }
  );
}

export function requestPasswordReset(email) {
  return sendRequest("/password-reset/", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function confirmPasswordReset(
  uidb64,
  token,
  password,
  passwordConfirmation
) {
  return sendRequest(
    `/password-reset/${uidb64}/${token}/`,
    {
      method: "POST",
      body: JSON.stringify({
        password,
        password_confirmation: passwordConfirmation,
      }),
    }
  );
}

export function verifyEmail(uidb64, token) {
  return sendRequest(
    `/verify-email/${uidb64}/${token}/`,
    {
      method: "GET",
    }
  );
}

export function revokeModerator(token, userId) {
  return sendRequest(
    `/admin/users/${userId}/revoke-moderator/`,
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );
}

export async function deactivateAccount(token) {
  return sendRequest("/deactivate/", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
    body: JSON.stringify({
      confirm: true,
    }),
  });
}

export async function reactivateAccount(email, password) {
  return sendRequest("/reactivate/", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });
}