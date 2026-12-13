import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { useTranslation } from "react-i18next";

import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from "../services/favoritesService";

import {
  getCafeById,
  deactivateCafe,
} from "../services/cafeService";

import { getCurrentUser } from "../services/authService";

function DetailRow({ icon, label, children }) {
  return (
    <div className="detail-row">
      <img src={`/icons/${icon}`} alt="" />

      <p>
        <strong>{label}</strong>
        {children}
      </p>
    </div>
  );
}

function getLocalizedValue(cafe, field, language) {
  return (
    cafe[`${field}_${language}`] ||
    cafe[field] ||
    cafe[`${field}_en`] ||
    cafe[`${field}_ka`] ||
    ""
  );
}

function getCafeImages(cafe) {
  const imageData = cafe?.image_urls ?? cafe?.image_url;

  const images = Array.isArray(imageData)
    ? imageData
    : [imageData];

  return images
    .map((image) => {
      if (typeof image === "string") {
        return image;
      }

      return (
        image?.url ||
        image?.image_url ||
        image?.path
      );
    })
    .filter(Boolean);
}

function getAmenityKey(amenity) {
  const value = String(amenity).toLowerCase().trim();

  if (
    value.includes("wifi") ||
    value.includes("wi-fi")
  ) {
    return "wifi";
  }

  if (
    value.includes("quiet") ||
    value.includes("noise") ||
    value.includes("მშვიდი") ||
    value.includes("გარემო")
  ) {
    return "quiet";
  }

  if (
    value.includes("laptop") ||
    value.includes("ლეპტოპ")
  ) {
    return "laptop_friendly";
  }

  if (
    value.includes("outdoor") ||
    value.includes("გარე")
  ) {
    return "outdoor_seating";
  }

  if (
    value.includes("pet") ||
    value.includes("შინაური") ||
    value.includes("ცხოველ")
  ) {
    return "pet_friendly";
  }

  return amenity;
}

function getAmenityIcon(amenity) {
  const icons = {
    wifi: "wifi-icon.png",
    quiet: "noise-icon.png",
    laptop_friendly: "laptop-icon.png",
    outdoor_seating: "food-icon.png",
    pet_friendly: "pet-icon.png",
  };

  return icons[getAmenityKey(amenity)] || "wifi-icon.png";
}

function getFoodCategoryKey(category) {
  const value = String(category).toLowerCase().trim();

  if (
    value.includes("georgian") ||
    value.includes("ქართული")
  ) {
    return "georgian";
  }

  if (
    value.includes("asian") ||
    value.includes("აზიური")
  ) {
    return "asian";
  }

  if (
    value.includes("mexican") ||
    value.includes("მექსიკური")
  ) {
    return "mexican";
  }

  if (
    value.includes("italian") ||
    value.includes("იტალიური")
  ) {
    return "italian";
  }

  return null;
}

function CafeDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { t, i18n } = useTranslation();

  const language =
    i18n.resolvedLanguage === "ka"
      ? "ka"
      : "en";

  const cafeId = id;

  const [cafe, setCafe] = useState(
    location.state?.cafe ?? null
  );

  const [cafeLoading, setCafeLoading] =
    useState(true);
  const [cafeError, setCafeError] = useState("");
  const [favoriteError, setFavoriteError] =
    useState("");
  const [currentImageIndex, setCurrentImageIndex] =
    useState(0);
  const [isFavorite, setIsFavorite] =
    useState(false);
  const [favoriteLoading, setFavoriteLoading] =
    useState(true);
  const [favoriteSubmitting, setFavoriteSubmitting] =
    useState(false);
  const [canManageCafe, setCanManageCafe] =
    useState(false);
  const [managementLoading, setManagementLoading] =
    useState(false);
  const [managementError, setManagementError] =
    useState("");

  useEffect(() => {
    let active = true;

    async function loadCafe() {
      setCafeLoading(true);
      setCafeError("");

      try {
        const cafeData = await getCafeById(
          id,
          language
        );

        if (active) {
          setCafe(cafeData);
          setCurrentImageIndex(0);
        }
      } catch (error) {
        if (active) {
          setCafe(null);
          setCafeError(error.message);
        }
      } finally {
        if (active) {
          setCafeLoading(false);
        }
      }
    }

    if (id) {
      loadCafe();
    } else {
      setCafe(null);
      setCafeLoading(false);
    }

    return () => {
      active = false;
    };
  }, [id, language]);

  useEffect(() => {
    let active = true;

    async function checkFavorite() {
      const token = localStorage.getItem("authToken");

      if (!token || !cafeId) {
        setIsFavorite(false);
        setFavoriteLoading(false);
        return;
      }

      setFavoriteLoading(true);

      try {
        const data = await getFavorites(
          token,
          language
        );

        if (active) {
          setIsFavorite(
            data.results.some(
              (favoriteCafe) =>
                favoriteCafe.cafe_id ===
                Number(cafeId)
            )
          );
        }
      } catch (error) {
        if (active) {
          setIsFavorite(false);
          setFavoriteError(error.message);
        }
      } finally {
        if (active) {
          setFavoriteLoading(false);
        }
      }
    }

    checkFavorite();

    return () => {
      active = false;
    };
  }, [cafeId, language]);

  useEffect(() => {
    let active = true;

    async function checkManagementAccess() {
      const token = localStorage.getItem("authToken");

      if (!token) {
        setCanManageCafe(false);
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

        setCanManageCafe(
          user.role_id === 2 ||
          user.role_id === 3 ||
          roleName.includes("administrator") ||
          roleName.includes("moderator")
        );
      } catch {
        if (active) {
          setCanManageCafe(false);
        }
      }
    }

    checkManagementAccess();

    return () => {
      active = false;
    };
  }, []);

  const cafeImages = getCafeImages(cafe);

  function showPreviousImage() {
    setCurrentImageIndex((currentIndex) =>
      currentIndex === 0
        ? cafeImages.length - 1
        : currentIndex - 1
    );
  }

  function showNextImage() {
    setCurrentImageIndex((currentIndex) =>
      currentIndex === cafeImages.length - 1
        ? 0
        : currentIndex + 1
    );
  }

  async function toggleFavorite() {
    const token = localStorage.getItem("authToken");

    if (!token) {
      setFavoriteError(
        t(
          "favorites.loginRequired",
          "You should be logged in to save favorites."
        )
      );
      return;
    }

    if (
      !cafeId ||
      favoriteLoading ||
      favoriteSubmitting
    ) {
      return;
    }

    setFavoriteSubmitting(true);
    setFavoriteError("");

    try {
      if (isFavorite) {
        await removeFavorite(token, cafeId);
        setIsFavorite(false);
      } else {
        await addFavorite(token, Number(cafeId));
        setIsFavorite(true);
      }
    } catch (error) {
      setFavoriteError(error.message);
    } finally {
      setFavoriteSubmitting(false);
    }
  }

  async function handleDeactivateCafe() {
    if (managementLoading) {
      return;
    }

    const confirmed = window.confirm(
      t(
        "cafeDetails.deactivateConfirm",
        "Are you sure you want to deactivate this café?"
      )
    );

    if (!confirmed) {
      return;
    }

    setManagementLoading(true);
    setManagementError("");

    try {
      await deactivateCafe(cafeId);
      navigate("/cafe");
    } catch (error) {
      setManagementError(
        error.message ||
          t(
            "cafeDetails.managementError",
            "Could not update this café."
          )
      );
    } finally {
      setManagementLoading(false);
    }
  }

  if (cafeLoading) {
    return (
      <main className="cafe-details-page">
        <p role="status">
          {t(
            "cafeDetails.loading",
            "Loading café details..."
          )}
        </p>
      </main>
    );
  }

  if (!cafe) {
    return (
      <main className="cafe-details-page">
        <h1>
          {cafeError ||
            t(
              "cafeDetails.notFound",
              "Café not found."
            )}
        </h1>

        <Link to="/cafe" className="back-button">
          {t("cafeDetails.back")}
        </Link>
      </main>
    );
  }

  const cafeName = getLocalizedValue(
    cafe,
    "name",
    language
  );

  const cafeDescription = getLocalizedValue(
    cafe,
    "description",
    language
  );

  const neighborhoodValue = getLocalizedValue(
    cafe,
    "neighborhood",
    language
  );

  const address = getLocalizedValue(
    cafe,
    "address",
    language
  );

  const neighborhood =
    language === "ka"
      ? neighborhoodValue
      : t(
          `neighborhoodNames.${neighborhoodValue}`,
          {
            defaultValue: neighborhoodValue,
          }
        );

  const rating =
    cafe.average_rating == null
      ? 0
      : Math.max(
          0,
          Math.min(
            5,
            Math.round(Number(cafe.average_rating))
          )
        );

  return (
    <main className="cafe-details-page">
      <Link to="/cafe" className="back-button">
        {t("cafeDetails.back")}
      </Link>

      <section className="cafe-details-card">
        <div className="cafe-details-image-section">
          <div className="cafe-image-carousel">
            <img
              src={
                cafeImages[currentImageIndex] ||
                "/cafe-image.jpg"
              }
              alt={cafeName}
            />

            {cafeImages.length > 1 && (
              <>
                <button
                  type="button"
                  className="image-arrow image-arrow-left"
                  onClick={showPreviousImage}
                  aria-label={t(
                    "cafeDetails.previousImage",
                    "Previous image"
                  )}
                >
                  ‹
                </button>

                <button
                  type="button"
                  className="image-arrow image-arrow-right"
                  onClick={showNextImage}
                  aria-label={t(
                    "cafeDetails.nextImage",
                    "Next image"
                  )}
                >
                  ›
                </button>

                <span className="image-counter">
                  {currentImageIndex + 1} /{" "}
                  {cafeImages.length}
                </span>
              </>
            )}
          </div>

          {cafeDescription && (
            <p className="cafe-details-description">
              {cafeDescription}
            </p>
          )}
        </div>

        <div className="cafe-details-info">
          <h1>{cafeName}</h1>

          {cafe.created_by_name && (
            <DetailRow
              icon="reviews-icon.png"
              label={`${t(
                "cafeDetails.createdBy",
                "Created by"
              )}: `}
            >
              {cafe.created_by_name}
            </DetailRow>
          )}

          {canManageCafe && (
            <div className="cafe-management-actions">
              <Link
                to={`/edit-cafe/${cafeId}`}
                state={{ cafe }}
                className="cafe-edit-button"
              >
                {t("cafeDetails.edit", "Edit café")}
              </Link>

              <button
                type="button"
                className="cafe-deactivate-button"
                onClick={handleDeactivateCafe}
                disabled={managementLoading}
              >
                {managementLoading
                  ? t(
                      "cafeDetails.updating",
                      "Updating..."
                    )
                  : t(
                      "cafeDetails.deactivate",
                      "Deactivate café"
                    )}
              </button>
            </div>
          )}

          {managementError && (
            <p
              role="alert"
              className="cafe-management-error"
            >
              {managementError}
            </p>
          )}

          <Link
            to="/map"
            state={{ selectedCafe: cafe }}
            className="location-map-link"
            title={t(
              "cafeDetails.viewOnMap",
              "View café on map"
            )}
          >
            <DetailRow
              icon="location-icon.png"
              label={`${t(
                "cafeDetails.location"
              )}: `}
            >
              {neighborhood}
            </DetailRow>
          </Link>

          <DetailRow
            icon="location-icon.png"
            label={`${t(
              "cafeDetails.address"
            )}: `}
          >
            {address || "—"}
          </DetailRow>

          <DetailRow
            icon="time-icon.png"
            label={`${t(
              "cafeDetails.openingHours"
            )}: `}
          >
            {cafe.opening_hours || "—"}
          </DetailRow>

          <div className="detail-row">
            <p>
              <strong>
                {t("cafeDetails.rating")}:{" "}
              </strong>

              {cafe.average_rating == null ? (
                t("cafeDetails.noRating")
              ) : (
                <>
                  <span
                    className="stars"
                    aria-label={`${rating} out of 5`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={
                          star <= rating
                            ? "star-filled"
                            : "star-empty"
                        }
                      >
                        ★
                      </span>
                    ))}
                  </span>{" "}
                  {cafe.average_rating}
                </>
              )}
            </p>
          </div>

          <section className="details-amenities">
            <h3>
              {t("cafeDetails.amenities")}
            </h3>

            <div className="amenities-grid">
              {(cafe.amenities || []).map(
                (amenity) => (
                  <div
                    className="amenity-item"
                    key={amenity}
                  >
                    <img
                      src={`/icons/${getAmenityIcon(
                        amenity
                      )}`}
                      alt=""
                      className="amenity-icon"
                    />

                    <span>
                      {t(
                        `amenityFilter.options.${getAmenityKey(
                          amenity
                        )}`,
                        {
                          defaultValue: amenity,
                        }
                      )}
                    </span>
                  </div>
                )
              )}
            </div>
          </section>

          <section className="details-food-categories">
            <h3 className="food-categories-title">
              <img
                src="/icons/food-icon.png"
                alt=""
                className="food-category-heading-icon"
              />

              {t(
                "cafeDetails.foodCategories",
                "Food Categories"
              )}
            </h3>

            <div className="food-categories-grid">
              {(cafe.food_categories || []).map(
                (category) => {
                  const categoryKey =
                    getFoodCategoryKey(category);

                  return (
                    <span
                      className="food-category-item"
                      key={category}
                    >
                      {categoryKey
                        ? t(
                            `preferences.foodCategories.${categoryKey}`,
                            category
                          )
                        : category}
                    </span>
                  );
                }
              )}
            </div>
          </section>

          <Link
            to="/reviews"
            state={{ cafe }}
            className="reviews-link"
          >
            <DetailRow
              icon="reviews-icon.png"
              label={`${t(
                "cafeDetails.reviews"
              )}: `}
            >
              {t("cafeDetails.viewReviews")}
            </DetailRow>
          </Link>

          <DetailRow
            icon="money-icon.png"
            label={`${t(
              "cafeDetails.priceLevel"
            )}: `}
          >
            {cafe.price_level}
          </DetailRow>

          <div className="favorite-action">
            <button
              type="button"
              className={`favorite-button ${
                isFavorite ? "is-favorite" : ""
              }`}
              onClick={toggleFavorite}
              disabled={
                favoriteLoading ||
                favoriteSubmitting
              }
              aria-label={
                isFavorite
                  ? t(
                      "cafeDetails.removeFavorite"
                    )
                  : t(
                      "cafeDetails.addFavorite"
                    )
              }
            >
              {isFavorite ? "♥" : "♡"}
            </button>

            {favoriteError && (
              <p
                role="alert"
                className="favorite-login-error"
              >
                {favoriteError}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default CafeDetails;