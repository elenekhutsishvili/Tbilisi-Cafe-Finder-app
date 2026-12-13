import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";

import { API_BASE_URL } from "../config/api";

function RecommendedCafes({
  recommendations: providedRecommendations,
}) {
  const { t, i18n } = useTranslation();
  const location = useLocation();

  const language =
    i18n.resolvedLanguage === "ka" ? "ka" : "en";

  const requestPayload = location.state?.requestPayload;

  const [fetchedRecommendations, setFetchedRecommendations] =
    useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Existing supplied results can be displayed directly
    // when no saved preference payload is available.
    if (
      providedRecommendations !== undefined &&
      !requestPayload
    ) {
      return;
    }

    const controller = new AbortController();

    async function fetchRecommendations() {
      setLoading(true);
      setError("");
      setFetchedRecommendations([]);

      try {
        const url =
          `${API_BASE_URL}/recommendations/?lang=${language}`;

        const options = requestPayload
          ? {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(requestPayload),
              signal: controller.signal,
            }
          : {
              signal: controller.signal,
            };

        const response = await fetch(url, options);

        if (!response.ok) {
          throw new Error(t("recommendations.error"));
        }

        const data = await response.json();

        if (!Array.isArray(data.results)) {
          throw new Error(t("recommendations.error"));
        }

        if (!controller.signal.aborted) {
          setFetchedRecommendations(data.results);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(t("recommendations.error"));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchRecommendations();

    return () => controller.abort();
  }, [language, requestPayload, providedRecommendations, t]);

  const useProvidedResults =
    providedRecommendations !== undefined &&
    !requestPayload;

  const recommendations = useProvidedResults
    ? providedRecommendations
    : fetchedRecommendations;

  if (!useProvidedResults && loading) {
    return (
      <p className="recommendations-message" role="status">
        {t("recommendations.loading")}
      </p>
    );
  }

  if (error && !useProvidedResults) {
    return (
      <p className="recommendations-message" role="alert">
        {error}
      </p>
    );
  }

  if (recommendations.length === 0) {
    return (
      <p className="recommendations-message">
        {t("recommendations.noResults")}
      </p>
    );
  }

  const sortedRecommendations = [...recommendations].sort((a, b) => {
  const matchA = a.match_percentage;
  const matchB = b.match_percentage;

  if (matchA == null && matchB != null) return 1;
  if (matchA != null && matchB == null) return -1;

  if (matchA !== matchB) {
    return (matchB ?? -1) - (matchA ?? -1);
  }

  const ratingA = a.average_rating;
  const ratingB = b.average_rating;

  if (ratingA == null && ratingB != null) return 1;
  if (ratingA != null && ratingB == null) return -1;

  if (ratingA !== ratingB) {
    return (ratingB ?? -1) - (ratingA ?? -1);
  }

  return (a.name ?? "").localeCompare(
    b.name ?? "",
    undefined,
    { sensitivity: "base" }
  );
});

  return (
    <section className="recommendations-section">
      <h2>{t("recommendations.title")}</h2>

      <div className="recommendations-grid">
        {sortedRecommendations.map((cafe, index) => (
          <article
            className="recommendation-card"
            key={
              cafe.cafe_id ??
              cafe.id ??
              `${cafe.name}-${index}`
            }
          >
            <h3>{cafe.name}</h3>

            {cafe.match_percentage != null ? (
              <p className="match-score">
                {t("recommendations.match", {
                  percentage: cafe.match_percentage,
                })}
              </p>
            ) : (
              <p className="match-score">
                {t("recommendations.noScore")}
              </p>
            )}

            {cafe.explanations?.length > 0 && (
              <ul className="recommendation-explanations">
                {cafe.explanations.map(
                  (explanation, explanationIndex) => (
                    <li key={explanationIndex}>
                      {explanation}
                    </li>
                  )
                )}
              </ul>
            )}

            {(cafe.cafe_id != null ||
              cafe.id != null) && (
              <Link
                to={`/cafe-details/${
                  cafe.cafe_id ?? cafe.id
                }`}
                state={{ cafe }}
                className="recommendation-details-button"
              >
                {t("recommendations.details")}
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default RecommendedCafes;