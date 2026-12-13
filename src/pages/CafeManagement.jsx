import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import {
  getManagedCafes,
  deactivateCafe,
  reactivateCafe,
} from "../services/cafeService";

function CafeManagement() {
  const { t } = useTranslation();

  const [cafes, setCafes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] =
    useState(null);

  useEffect(() => {
    async function loadCafes() {
      setLoading(true);
      setError("");

      try {
        const data = await getManagedCafes();
        setCafes(Array.isArray(data) ? data : []);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    loadCafes();
  }, []);

  async function handleDeactivate(cafeId) {
    const confirmed = window.confirm(
      t(
        "management.deactivateConfirm",
        "Are you sure you want to deactivate this café?"
      )
    );

    if (!confirmed) {
      return;
    }

    setActionLoading(cafeId);
    setError("");

    try {
      const updatedCafe =
        await deactivateCafe(cafeId);

      setCafes((previousCafes) =>
        previousCafes.map((cafe) =>
          cafe.cafe_id === cafeId
            ? {
                ...cafe,
                is_active:
                  updatedCafe.is_active ?? false,
              }
            : cafe
        )
      );
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReactivate(cafeId) {
    const confirmed = window.confirm(
      t(
        "management.reactivateConfirm",
        "Are you sure you want to reactivate this café?"
      )
    );

    if (!confirmed) {
      return;
    }

    setActionLoading(cafeId);
    setError("");

    try {
      const updatedCafe =
        await reactivateCafe(cafeId);

      setCafes((previousCafes) =>
        previousCafes.map((cafe) =>
          cafe.cafe_id === cafeId
            ? {
                ...cafe,
                is_active:
                  updatedCafe.is_active ?? true,
              }
            : cafe
        )
      );
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <main className="cafe-management-page">
        <p>
          {t(
            "management.loading",
            "Loading café management..."
          )}
        </p>
      </main>
    );
  }

  return (
    <main className="cafe-management-page">
      <section className="cafe-management-card">
        <Link
          to="/profile"
          className="back-button"
        >
          {t(
            "management.back",
            "Back to profile"
          )}
        </Link>

        <h1>
          {t(
            "management.title",
            "Manage cafés"
          )}
        </h1>

        {error && (
          <p role="alert" className="management-error">
            {error}
          </p>
        )}

        {cafes.length === 0 && !error && (
          <p>
            {t(
              "management.noCafes",
              "No cafés available."
            )}
          </p>
        )}

        <div className="management-cafe-list">
          {cafes.map((cafe) => (
            <article
              className="management-cafe-item"
              key={cafe.cafe_id}
            >
              <h2>
                {cafe.name ||
                  cafe.name_en ||
                  cafe.name_ka}
              </h2>

              <p>
                <strong>
                  {t(
                    "management.status",
                    "Status"
                  )}
                  :
                </strong>{" "}
                {cafe.is_active
                  ? t(
                      "management.active",
                      "Active"
                    )
                  : t(
                      "management.inactive",
                      "Inactive"
                    )}
              </p>

              {cafe.created_by_name && (
                <p>
                  <strong>
                    {t(
                      "management.createdBy",
                      "Created by"
                    )}
                    :
                  </strong>{" "}
                  {cafe.created_by_name}
                </p>
              )}

              <div className="cafe-management-actions">
                <Link
                  to={`/edit-cafe/${cafe.cafe_id}`}
                  className="cafe-edit-button"
                >
                  {t(
                    "management.edit",
                    "Edit café"
                  )}
                </Link>

                {cafe.is_active ? (
                  <button
                    type="button"
                    className="cafe-deactivate-button"
                    onClick={() =>
                      handleDeactivate(
                        cafe.cafe_id
                      )
                    }
                    disabled={
                      actionLoading ===
                      cafe.cafe_id
                    }
                  >
                    {actionLoading ===
                    cafe.cafe_id
                      ? t(
                          "management.working",
                          "Please wait..."
                        )
                      : t(
                          "management.deactivate",
                          "Deactivate café"
                        )}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cafe-reactivate-button"
                    onClick={() =>
                      handleReactivate(
                        cafe.cafe_id
                      )
                    }
                    disabled={
                      actionLoading ===
                      cafe.cafe_id
                    }
                  >
                    {actionLoading ===
                    cafe.cafe_id
                      ? t(
                          "management.working",
                          "Please wait..."
                        )
                      : t(
                          "management.reactivate",
                          "Reactivate café"
                        )}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default CafeManagement;