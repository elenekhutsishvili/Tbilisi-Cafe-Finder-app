import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import AmenityFilter from "../components/AmenityFilter";
import NeighborhoodFilter from "../components/NeighborhoodFilter";
import PriceFilter from "../components/PriceFilter";
import RatingFilter from "../components/RatingFilter";
import useDebounce from "../hooks/useDebounce";
import { getCafes, getNeighborhoods } from "../services/cafeService";

function getCafeImage(cafe) {
  const imageData = cafe.image_urls ?? cafe.image_url;

  const images = Array.isArray(imageData)
    ? imageData
    : [imageData];

  const firstImage = images.find((image) => {
    if (typeof image === "string") {
      return image.trim();
    }

    return (
      image?.url ||
      image?.image_url ||
      image?.path
    );
  });

  if (!firstImage) {
    return "/cafe-image.jpg";
  }

  if (typeof firstImage === "string") {
    return firstImage;
  }

  return (
    firstImage.url ||
    firstImage.image_url ||
    firstImage.path ||
    "/cafe-image.jpg"
  );
}

function Cafe() {
  const { t, i18n } = useTranslation();
  const searchInputRef = useRef(null);

  const language =
    i18n.resolvedLanguage === "ka" ? "ka" : "en";

  const [selectedAmenities, setSelectedAmenities] = useState([]);
  const [selectedNeighborhood, setSelectedNeighborhood] =
    useState("");
  const [selectedMaxPrice, setSelectedMaxPrice] =
    useState("");
  const [minRating, setMinRating] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(
    searchQuery,
    300
  );

  const [neighborhoods, setNeighborhoods] = useState([]);
  const [cafes, setCafes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [neighborhoodError, setNeighborhoodError] =
    useState(false);

  const [neighborhoodLanguage, setNeighborhoodLanguage] =
    useState(language);

  const activeNeighborhood =
    neighborhoodLanguage === language
      ? selectedNeighborhood
      : "";

  useEffect(() => {
    let active = true;

    async function loadNeighborhoods() {
      try {
        const results = await getNeighborhoods(language);

        if (active) {
          setNeighborhoods(results);
          setNeighborhoodError(false);
          setSelectedNeighborhood("");
          setNeighborhoodLanguage(language);
        }
      } catch {
        if (active) {
          setNeighborhoods([]);
          setNeighborhoodError(true);
          setSelectedNeighborhood("");
          setNeighborhoodLanguage(language);
        }
      }
    }

    loadNeighborhoods();

    return () => {
      active = false;
    };
  }, [language]);

  useEffect(() => {
    let active = true;

    async function loadCafes() {
      setLoading(true);
      setError(false);

      try {
        const results = await getCafes(
          selectedAmenities,
          activeNeighborhood,
          selectedMaxPrice,
          debouncedSearchQuery,
          language,
          null,
          minRating
        );

        if (active) {
          setCafes(results);
        }
      } catch {
        if (active) {
          setError(true);
          setCafes([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCafes();

    return () => {
      active = false;
    };
  }, [
    selectedAmenities,
    activeNeighborhood,
    selectedMaxPrice,
    debouncedSearchQuery,
    language,
    minRating,
  ]);

  return (
    <main className="cafe-page">
      <h1>{t("cafe.title")}</h1>

      <p>{t("cafe.description")}</p>

      {neighborhoodError && (
        <p role="alert">
          {t("cafe.neighborhoodError")}
        </p>
      )}

      <div className="search-row">
        <input
          ref={searchInputRef}
          className="cafe-search"
          type="search"
          aria-label={t("cafeSearch.label")}
          placeholder={t("cafe.searchPlaceholder")}
          value={searchQuery}
          onChange={(event) =>
            setSearchQuery(event.target.value)
          }
        />

        <button
          type="button"
          className="search-button"
          aria-label={t("cafe.searchAriaLabel")}
          onClick={() =>
            searchInputRef.current?.focus()
          }
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <line
              x1="16"
              y1="16"
              x2="21"
              y2="21"
            />
          </svg>
        </button>
      </div>

      <div className="basic-filters-row">
        <NeighborhoodFilter
          neighborhoods={
            neighborhoodLanguage === language
              ? neighborhoods
              : []
          }
          selectedNeighborhood={activeNeighborhood}
          onChange={setSelectedNeighborhood}
        />

        <PriceFilter
          selectedMaxPrice={selectedMaxPrice}
          onChange={setSelectedMaxPrice}
        />

        <RatingFilter
          minRating={minRating}
          onChange={setMinRating}
        />
      </div>

      <AmenityFilter
        selectedAmenities={selectedAmenities}
        onChange={setSelectedAmenities}
      />

      {loading && (
        <p role="status">{t("cafe.loading")}</p>
      )}

      {error && (
        <p role="alert">{t("cafe.error")}</p>
      )}

      {!loading && !error && (
        <section
          aria-label={t("cafe.results", {
            count: cafes.length,
          })}
        >
          <h2>
            {t("cafe.results", {
              count: cafes.length,
            })}
          </h2>

          {cafes.length === 0 ? (
            <p>{t("cafe.noResults")}</p>
          ) : (
            <div className="cafe-grid">
              {cafes.map((cafe) => (
                <article
                  className="featured-card"
                  key={cafe.id ?? cafe.cafe_id}
                >
                  <img
                    src={getCafeImage(cafe)}
                    alt={cafe.name}
                  />

                  <div className="featured-card-content">
                    <h2 title={cafe.name}>
                      {cafe.name}
                    </h2>

                    <p>
                      {t("cafe.location")}:{" "}
                      {cafe.neighborhood}
                    </p>

                    <p className="cafe-rating">
                      {cafe.average_rating == null ? (
                        t("cafe.noRating")
                      ) : (
                        <>
                          <span className="stars">
  {[1, 2, 3, 4, 5].map((star) => (
    <span
      key={star}
      className={
        star <= Math.round(Number(cafe.average_rating || 0))
          ? "star-filled"
          : "star-empty"
      }
    >
      ★
    </span>
  ))}
</span>
                          {cafe.average_rating}
                        </>
                      )}
                    </p>

                    <Link
                      to={`/cafe-details/${
                        cafe.id ?? cafe.cafe_id
                      }`}
                      state={{ cafe }}
                      className="details-button"
                    >
                      {t("cafe.details")}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default Cafe;