
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import { API_BASE_URL } from "../config/api";
import NeighborhoodFilter from "../components/NeighborhoodFilter";
import { getNeighborhoods } from "../services/cafeService";
import useGeolocation from "../hooks/useGeolocation";
import { getSavedPreferences, savePreferences, } from "../services/preferencesService";

const initialPreferences = {
  neighborhood: "",
  max_price_level: "",
  max_distance_km: "",
  preferred_food_category_id: "",
  amenities: {
    wifi: "no_preference",
    quiet: "no_preference",
    laptop_friendly: "no_preference",
    outdoor_seating: "no_preference",
    pet_friendly: "no_preference",
  },
};

const amenities = [
  {
    key: "outdoor_seating",
    label: "Outdoor seating",
    icon: "food-icon.png",
  },
  {
    key: "pet_friendly",
    label: "Pet-friendly",
    icon: "pet-icon.png",
  },
  {
    key: "quiet",
    label: "Noise level",
    icon: "noise-icon.png",
  },
  {
    key: "laptop_friendly",
    label: "Laptop & outlet accessibility",
    icon: "laptop-icon.png",
  },
];

const foodCategories = [
  { id: 1, key: "georgian" },
  { id: 2, key: "asian" },
  { id: 3, key: "mexican" },
  { id: 4, key: "italian" },
];

function Preference() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === "ka" ? "ka" : "en";
  const { getLocation } = useGeolocation();

  const [preferences, setPreferences] =
    useState(initialPreferences);

  const [isLoadingPreferences, setIsLoadingPreferences] =
    useState(Boolean(localStorage.getItem("authToken")));
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [neighborhoods, setNeighborhoods] =
    useState([]);

  const [neighborhoodError, setNeighborhoodError] =
    useState("");

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      setIsLoadingPreferences(false);
      return;
    }

    let active = true;

    async function loadSavedPreferences() {
      try {
        const saved = await getSavedPreferences(token);

        if (!active) return;

        setPreferences((previous) => ({
          ...previous,
          max_price_level:
            saved.max_price_level == null
              ? ""
              : String(saved.max_price_level),
          max_distance_km:
            saved.max_distance_km == null
              ? ""
              : String(saved.max_distance_km),
          preferred_food_category_id:
            saved.preferred_food_category_id == null
              ? ""
              : String(saved.preferred_food_category_id),
          amenities: {
            ...initialPreferences.amenities,
            ...saved.amenities,
          },
        }));
      } catch (error) {
        if (active) {
          setMessage(
            error.message || "Could not load saved preferences."
          );
        }
      } finally {
        if (active) {
          setIsLoadingPreferences(false);
        }
      }
    }

    loadSavedPreferences();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadNeighborhoods() {
      try {
        const results = await getNeighborhoods(language);

        if (active) {
          setNeighborhoods(results);
          setNeighborhoodError("");

          // Reset the selected neighborhood when language changes.
          setPreferences((previous) => ({
            ...previous,
            neighborhood: "",
          }));
        }
      } catch {
        if (active) {
          setNeighborhoods([]);
          setNeighborhoodError(
            t(
              "preferences.neighborhoodError",
              "Could not load neighborhoods."
            )
          );
        }
      }
    }


    loadNeighborhoods();

    return () => {
      active = false;
    };
  }, [language, t]);

  function updatePreference(field, value) {
    setPreferences((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
  }

  function updateAmenity(amenity, value) {
    setPreferences((previous) => ({
      ...previous,
      amenities: {
        ...previous.amenities,
        [amenity]: value,
      },
    }));

    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setMessage("");
    setIsSubmitting(true);

    try {
      const payload = {
        ...preferences,
      };

      const token = localStorage.getItem("authToken");

      if (token) {
        await savePreferences(token, {
          max_price_level:
            preferences.max_price_level === ""
              ? null
              : Number(preferences.max_price_level),
          max_distance_km:
            preferences.max_distance_km === ""
              ? null
              : Number(preferences.max_distance_km),
          preferred_food_category_id:
            preferences.preferred_food_category_id === ""
              ? null
              : Number(preferences.preferred_food_category_id),
          amenities: preferences.amenities,
        });
      }


      let locationUnavailable = false;

      if (preferences.max_distance_km !== "") {
        try {
          const position = await getLocation();
          payload.user_latitude = position.latitude;
          payload.user_longitude = position.longitude;

        } catch (error) {
          // Continue without distance scoring if location is unavailable.
          if ([0, 1, 2, 3].includes(error.code)) {
            locationUnavailable = true;
          } else {
            throw error;
          }
        }
      }

      const response = await fetch(
        `${API_BASE_URL}/recommendations/?lang=${language}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
          t(
            "preferences.recommendationError",
            "Could not load recommendations."
          )
        );
      }

      navigate("/recommendations-preview", {
        state: {
          recommendations: data.results,
          requestPayload: payload,
          locationUnavailable,
        },
      });
    } catch (error) {
      if (error.code === 1) {
        setMessage(
          t(
            "preferences.locationDenied",
            "Location permission was denied. Please allow location access to use distance filtering."
          )
        );
      } else if (error.code === 2) {
        setMessage(
          t(
            "preferences.locationUnavailable",
            "Your location is unavailable. Please check your device location settings."
          )
        );
      } else if (error.code === 3) {
        setMessage(
          t(
            "preferences.locationTimeout",
            "Getting your location took too long. Please try again."
          )
        );
      } else {
        setMessage(
          error.message ||
          t(
            "preferences.recommendationError",
            "Could not load recommendations."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function preferenceOptions() {
    return (
      <>
        <option value="no_preference">
          {t("preferences.noPreference")}
        </option>

        <option value="preferred">
          {t("preferences.preferred")}
        </option>

        <option value="required">
          {t("preferences.required")}
        </option>
      </>
    );
  }

  return (
    <main className="preferences-page">
      <h1 className="preferences-title">
        {t("preferences.title", "My preferences")}
      </h1>

      <form
        className="preferences-form"
        onSubmit={handleSubmit}
      >
        <div className="preferences-grid">
          <div className="preferences-column">
            <div className="preference-item location-preference">
              <img
                src="/icons/location-icon.png"
                alt=""
              />

              <div className="location-preference-content">
                <h3>
                  {t(
                    "preferences.location",
                    "My preferred location"
                  )}
                </h3>

                <div className="location-controls">
                  <NeighborhoodFilter
                    neighborhoods={neighborhoods}
                    selectedNeighborhood={
                      preferences.neighborhood
                    }
                    onChange={(value) =>
                      updatePreference(
                        "neighborhood",
                        value
                      )
                    }
                  />

                  <div className="distance-control">
                    <label htmlFor="distance">
                      {t(
                        "preferences.maxDistance",
                        "Maximum distance"
                      )}
                    </label>

                    <select
                      id="distance"
                      value={
                        preferences.max_distance_km
                      }
                      onChange={(event) =>
                        updatePreference(
                          "max_distance_km",
                          event.target.value
                        )
                      }
                    >
                      <option value="">
                        {t("preferences.noPreference")}
                      </option>

                      <option value="1">
                        {t("preferences.withinKm", {
                          count: 1,
                        })}
                      </option>

                      <option value="3">
                        {t("preferences.withinKm", {
                          count: 3,
                        })}
                      </option>

                      <option value="5">
                        {t("preferences.withinKm", {
                          count: 5,
                        })}
                      </option>
                    </select>
                  </div>
                </div>

                {neighborhoodError && (
                  <p role="alert">
                    {neighborhoodError}
                  </p>
                )}
              </div>
            </div>

            <div className="preference-item">
              <img
                src="/icons/money-icon.png"
                alt=""
              />

              <div>
                <label htmlFor="price">
                  {t("preferences.priceRange")}
                </label>

                <select
                  id="price"
                  value={
                    preferences.max_price_level
                  }
                  onChange={(event) =>
                    updatePreference(
                      "max_price_level",
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    {t("preferences.noPreference")}
                  </option>

                  <option value="1">
                    {t("preferences.affordable")}
                  </option>

                  <option value="2">
                    {t("preferences.moderate")}
                  </option>

                  <option value="3">
                    {t("preferences.expensive")}
                  </option>
                </select>
              </div>
            </div>

            <div className="preference-item">
              <img
                src="/icons/wifi-icon.png"
                alt=""
              />

              <div>
                <label htmlFor="wifi">
                  {t("preferences.wifi")}
                </label>

                <select
                  id="wifi"
                  value={preferences.amenities.wifi}
                  onChange={(event) =>
                    updateAmenity(
                      "wifi",
                      event.target.value
                    )
                  }
                >
                  {preferenceOptions()}
                </select>
              </div>
            </div>

            <div className="preference-item">
              <img
                src="/icons/food-icon.png"
                alt=""
              />

              <div>
                <label htmlFor="food">
                  {t(
                    "preferences.preferredFoodCategory"
                  )}
                </label>

                <select
                  id="food"
                  value={
                    preferences.preferred_food_category_id
                  }
                  onChange={(event) =>
                    updatePreference(
                      "preferred_food_category_id",
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    {t("preferences.noPreference")}
                  </option>

                  {foodCategories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {t(
                        `preferences.foodCategories.${category.key}`
                      )}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="preferences-column">
            {amenities.map((amenity) => (
              <div
                className="preference-item"
                key={amenity.key}
              >
                <img
                  src={`/icons/${amenity.icon}`}
                  alt=""
                />

                <div>
                  <label htmlFor={amenity.key}>
                    {t(
                      `amenityFilter.options.${amenity.key}`,
                      amenity.label
                    )}
                  </label>

                  <select
                    id={amenity.key}
                    value={
                      preferences.amenities[
                      amenity.key
                      ]
                    }
                    onChange={(event) =>
                      updateAmenity(
                        amenity.key,
                        event.target.value
                      )
                    }
                  >
                    {preferenceOptions()}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="save-preferences-button"
          disabled={isSubmitting || isLoadingPreferences}
        >
          {isSubmitting
            ? t("preferences.loading", "Loading...")
            : t(
              "preferences.getRecommendations",
              "Get recommendations"
            )}
        </button>

        {message && (
          <p
            className="preferences-message"
            role="alert"
          >
            {message}
          </p>
        )}
      </form>
    </main>
  );
}

export default Preference;