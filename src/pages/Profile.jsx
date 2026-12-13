import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import {
  getCurrentUser,
  getModeratorRequest,
  submitModeratorRequest,
  getModeratorRequests,
  reviewModeratorRequest,
  revokeModerator,
  deactivateAccount,
} from "../services/authService";

function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [moderatorRequest, setModeratorRequest] =
    useState(null);
  const [adminRequests, setAdminRequests] = useState([]);
  const [moderatorReason, setModeratorReason] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [moderatorSubmitting, setModeratorSubmitting] =
    useState(false);
  const [reviewingRequest, setReviewingRequest] =
    useState(false);
  const [revokingModeratorId, setRevokingModeratorId] =
    useState(null);
  const [accountLoading, setAccountLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [moderatorError, setModeratorError] =
    useState("");
  const [moderatorMessage, setModeratorMessage] =
    useState("");
  const [adminError, setAdminError] = useState("");
  const [accountError, setAccountError] =
    useState("");

  useEffect(() => {
    async function loadProfile() {
      const token = localStorage.getItem("authToken");

      if (!token) {
        setError(
          t(
            "profile.loginRequired",
            "Please log in to view your profile."
          )
        );
        setLoading(false);
        return;
      }

      try {
        const profileData = await getCurrentUser(token);
        setUser(profileData);

        try {
          const requestData =
            await getModeratorRequest(token);

          setModeratorRequest(requestData);
        } catch {
          setModeratorError(
            t(
              "profile.moderatorLoadError",
              "Could not load moderator request status."
            )
          );
        }

        const roleName = String(
          profileData.role || ""
        )
          .trim()
          .toLowerCase();

        const isAdministrator =
          profileData.role_id === 2 ||
          roleName.includes("administrator");

        if (isAdministrator) {
          try {
            const requests =
              await getModeratorRequests(token);

            setAdminRequests(requests);
          } catch {
            setAdminError(
              t(
                "profile.adminRequestsError",
                "Could not load moderator requests."
              )
            );
          }
        }
      } catch {
        setError(
          t(
            "profile.loadError",
            "Could not load your profile."
          )
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [t]);

  async function handleModeratorRequest(event) {
    event.preventDefault();

    if (!moderatorReason.trim()) {
      setModeratorError(
        t(
          "profile.moderatorReasonRequired",
          "Please explain why you want moderator access."
        )
      );
      return;
    }

    const token = localStorage.getItem("authToken");

    if (!token) {
      return;
    }

    setModeratorSubmitting(true);
    setModeratorError("");
    setModeratorMessage("");

    try {
      const requestData = await submitModeratorRequest(
        token,
        moderatorReason.trim()
      );

      setModeratorRequest(requestData);
      setModeratorReason("");

      setModeratorMessage(
        t(
          "profile.moderatorRequestSent",
          "Your moderator request was submitted."
        )
      );
    } catch (requestError) {
      setModeratorError(
        requestError.message ||
          t(
            "profile.moderatorRequestError",
            "Could not submit your moderator request."
          )
      );
    } finally {
      setModeratorSubmitting(false);
    }
  }

  async function handleReview(requestId, decision) {
    const token = localStorage.getItem("authToken");

    if (!token) {
      return;
    }

    setReviewingRequest(true);
    setAdminError("");

    try {
      const updatedRequest =
        await reviewModeratorRequest(
          token,
          requestId,
          decision
        );

      setAdminRequests((previousRequests) =>
        previousRequests.map((request) =>
          request.request_id === requestId
            ? updatedRequest
            : request
        )
      );
    } catch (reviewError) {
      setAdminError(
        reviewError.message ||
          t(
            "profile.reviewError",
            "Could not review this request."
          )
      );
    } finally {
      setReviewingRequest(false);
    }
  }

  async function handleRevokeModerator(userId) {
    const token = localStorage.getItem("authToken");

    if (!token || !userId) {
      return;
    }

    const confirmed = window.confirm(
      t(
        "profile.revokeModeratorConfirm",
        "Are you sure you want to remove this user's moderator access?"
      )
    );

    if (!confirmed) {
      return;
    }

    setRevokingModeratorId(userId);
    setAdminError("");

    try {
      await revokeModerator(token, userId);

      setAdminRequests((previousRequests) =>
        previousRequests.map((request) =>
          request.user?.user_id === userId
            ? {
                ...request,
                user: {
                  ...request.user,
                  role: "Regular User",
                },
              }
            : request
        )
      );
    } catch (revokeError) {
      setAdminError(
        revokeError.message ||
          t(
            "profile.revokeModeratorError",
            "Could not remove moderator access."
          )
      );
    } finally {
      setRevokingModeratorId(null);
    }
  }

  async function handleDeactivateAccount() {
    const token = localStorage.getItem("authToken");

    if (!token || accountLoading) {
      return;
    }

    const confirmed = window.confirm(
      t(
        "profile.deactivateConfirm",
        "Are you sure you want to deactivate your account?"
      )
    );

    if (!confirmed) {
      return;
    }

    setAccountLoading(true);
    setAccountError("");

    try {
      await deactivateAccount(token);

      localStorage.removeItem("authToken");
      navigate("/login");
    } catch (accountRequestError) {
      setAccountError(
        accountRequestError.message ||
          t(
            "profile.deactivateError",
            "Could not deactivate your account."
          )
      );
      setAccountLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="profile-page">
        <p>
          {t(
            "profile.loading",
            "Loading profile..."
          )}
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="profile-page">
        <p role="alert">{error}</p>
      </main>
    );
  }

  const normalizedRole = String(user.role || "")
    .trim()
    .toLowerCase();

  const initials = user.full_name
    .split(" ")
    .map((name) => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleTranslationKeys = {
    "regular user": "regularUser",
    administrator: "administrator",
    moderator: "moderator",
  };

  const translatedRole =
    roleTranslationKeys[normalizedRole]
      ? t(
          `roles.${roleTranslationKeys[normalizedRole]}`,
          user.role
        )
      : user.role;

  const hasModeratorAccess =
    user.role_id === 3 ||
    normalizedRole.includes("moderator");

  const canRequestModerator =
    user.role_id === 1 ||
    normalizedRole.includes("regular") ||
    normalizedRole === "user";

  const isAdministrator =
    user.role_id === 2 ||
    normalizedRole.includes("administrator");

  const canManageCafes =
    user.role_id === 2 ||
    user.role_id === 3 ||
    normalizedRole.includes("administrator") ||
    normalizedRole.includes("moderator");

  const requestStatus =
    moderatorRequest?.status === "approved" &&
    !hasModeratorAccess
      ? "none"
      : moderatorRequest?.status || "none";

  const visibleAdminRequests =
    adminRequests.filter((request) => {
      const requestRole = String(
        request.user?.role || ""
      )
        .trim()
        .toLowerCase();

      return (
        request.status === "pending" ||
        requestRole === "moderator"
      );
    });

  return (
    <main className="profile-page">
      <section className="profile-layout">
        <div className="profile-main">
          <div className="profile-left">
            <div className="profile-avatar">
              {initials}
            </div>

            <div className="profile-actions">
              <Link
                to="/preference"
                className="profile-outline-button"
              >
                {t(
                  "profile.preferences",
                  "My preferences"
                )}
              </Link>

              <Link
                to="/favorites"
                className="profile-outline-button"
              >
                {t(
                  "profile.favorites",
                  "My favorites"
                )}
              </Link>
            </div>

            {canManageCafes && (
              <>
                <Link
                  to="/cafe-management"
                  className="profile-outline-button profile-management-button"
                >
                  {t(
                    "profile.manageCafes",
                    "Manage cafés"
                  )}
                </Link>

                <Link
                  to="/create-cafe"
                  className="profile-outline-button profile-create-cafe-button"
                >
                  {t(
                    "profile.createCafe",
                    "Create a café"
                  )}
                </Link>
              </>
            )}

            <button
              type="button"
              className="profile-deactivate-button"
              onClick={handleDeactivateAccount}
              disabled={accountLoading}
            >
              {accountLoading
                ? t(
                    "profile.deactivating",
                    "Deactivating..."
                  )
                : t(
                    "profile.deactivateAccount",
                    "Deactivate account"
                  )}
            </button>

            {accountError && (
              <p role="alert">{accountError}</p>
            )}
          </div>

          <div className="profile-details">
            <h1>{user.full_name}</h1>

            <h2>{translatedRole}</h2>

            <p className="profile-detail">
              <img
                src="/icons/email.icon.png"
                alt=""
                className="profile-contact-icon"
              />
              <span className="profile-email">
  {user.email}
</span>
            </p>

            <p className="profile-created">
              {t(
                "profile.memberSince",
                "Member since"
              )}{" "}
              {new Date(
                user.created_at
              ).toLocaleDateString()}
            </p>

            {canRequestModerator && (
              <section className="moderator-request-section">
                <h3>
                  {t(
                    "profile.moderatorTitle",
                    "Moderator access"
                  )}
                </h3>

                {requestStatus === "none" && (
                  <form
                    onSubmit={handleModeratorRequest}
                  >
                    <p>
                      {t(
                        "profile.moderatorDescription",
                        "Request access to help manage café information."
                      )}
                    </p>

                    <textarea
                      value={moderatorReason}
                      onChange={(event) =>
                        setModeratorReason(
                          event.target.value
                        )
                      }
                      placeholder={t(
                        "profile.moderatorReasonPlaceholder",
                        "Why would you like moderator access?"
                      )}
                      rows="4"
                    />

                    <button
                      type="submit"
                      className="profile-outline-button"
                      disabled={moderatorSubmitting}
                    >
                      {moderatorSubmitting
                        ? t(
                            "profile.submitting",
                            "Submitting..."
                          )
                        : t(
                            "profile.requestModerator",
                            "Request moderator access"
                          )}
                    </button>
                  </form>
                )}

                {requestStatus === "pending" && (
                  <p>
                    {t(
                      "profile.moderatorPending",
                      "Your moderator request is pending review."
                    )}
                  </p>
                )}

                {requestStatus === "approved" &&
                  hasModeratorAccess && (
                    <p>
                      {t(
                        "profile.moderatorApproved",
                        "Your moderator request was approved."
                      )}
                    </p>
                  )}

                {requestStatus === "rejected" && (
                  <p>
                    {t(
                      "profile.moderatorRejected",
                      "Your moderator request was rejected."
                    )}
                  </p>
                )}

                {moderatorError && (
                  <p role="alert">
                    {moderatorError}
                  </p>
                )}

                {moderatorMessage && (
                  <p role="status">
                    {moderatorMessage}
                  </p>
                )}
              </section>
            )}

            {isAdministrator && (
              <section className="admin-moderator-section">
                <h3>
                  {t(
                    "profile.adminRequestsTitle",
                    "Moderator requests"
                  )}
                </h3>

                {adminError && (
                  <p role="alert">{adminError}</p>
                )}

                {visibleAdminRequests.length === 0 ? (
                  <p>
                    {t(
                      "profile.noModeratorRequests",
                      "No moderator requests yet."
                    )}
                  </p>
                ) : (
                  visibleAdminRequests.map((request) => {
                    const requestUser =
                      request.user;

                    const isModerator =
                      String(
                        requestUser?.role || ""
                      )
                        .trim()
                        .toLowerCase() ===
                      "moderator";

                    return (
                      <article
                        className="moderator-request-card"
                        key={request.request_id}
                      >
                        <h4>
                          {requestUser?.full_name ||
                            request.full_name ||
                            `User ID: ${request.user}`}
                        </h4>

                        {(requestUser?.email ||
                          request.email) && (
                          <p>
                            {requestUser?.email ||
                              request.email}
                          </p>
                        )}

                        <p>{request.reason}</p>

                        <p>
                          <strong>
                            {t(
                              "profile.status",
                              "Status"
                            )}
                            :
                          </strong>{" "}
                          {t(
                            `moderatorStatuses.${request.status}`,
                            request.status
                          )}
                        </p>

                        {request.status ===
                          "pending" && (
                          <div className="moderator-review-actions">
                            <button
                              type="button"
                              onClick={() =>
                                handleReview(
                                  request.request_id,
                                  "approve"
                                )
                              }
                              disabled={
                                reviewingRequest
                              }
                            >
                              {t(
                                "profile.approve",
                                "Approve"
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleReview(
                                  request.request_id,
                                  "reject"
                                )
                              }
                              disabled={
                                reviewingRequest
                              }
                            >
                              {t(
                                "profile.reject",
                                "Reject"
                              )}
                            </button>
                          </div>
                        )}

                        {request.status ===
                          "approved" &&
                          isModerator && (
                            <button
                              type="button"
                              className="revoke-moderator-button"
                              onClick={() =>
                                handleRevokeModerator(
                                  requestUser.user_id
                                )
                              }
                              disabled={
                                revokingModeratorId ===
                                requestUser.user_id
                              }
                            >
                              {revokingModeratorId ===
                              requestUser.user_id
                                ? t(
                                    "profile.revokingModerator",
                                    "Removing access..."
                                  )
                                : t(
                                    "profile.revokeModerator",
                                    "Remove moderator access"
                                  )}
                            </button>
                          )}
                      </article>
                    );
                  })
                )}
              </section>
            )}
          </div>
        </div>

        <div className="profile-decoration">
          <img
            src="/profile-pattern.jpg"
            alt=""
          />
        </div>
      </section>
    </main>
  );
}

export default Profile;