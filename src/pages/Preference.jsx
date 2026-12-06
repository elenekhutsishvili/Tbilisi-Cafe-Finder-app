
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import NeighborhoodFilter from "../components/NeighborhoodFilter";
import { getNeighborhoods } from "../services/cafeService";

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
  "wifi",
  "quiet",
  "laptop_friendly",
  "outdoor_seating",
  "pet_friendly",
];

const foodCategories = [
  { id: 1, key: "georgian" },
  { id: 2, key: "asian" },
  { id: 3, key: "mexican" },
  { id: 4, key: "italian" },
];

function Preference() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [preferences, setPreferences] = useState(initialPreferences);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [neighborhoods, setNeighborhoods] = useState([]);
  const [neighborhoodError, setNeighborhoodError] = useState("");

  // Load neighborhoods from Django
  useEffect(() => {
    let active = true;

    async function loadNeighborhoods() {
      try {
        const results = await getNeighborhoods();

        if (active) {
          setNeighborhoods(results);
          setNeighborhoodError("");
        }
      } catch {
        if (active) {
          setNeighborhoodError(
            "Could not load neighborhoods."
          );
        }
      }
    }

    loadNeighborhoods();

    return () => {
      active = false;
    };
  }, []);

  // Update a regular preference
  function updatePreference(field, value) {
    setPreferences((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
  }

  // Update an amenity preference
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

  // Obtain browser location when distance is selected
  function getUserLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(
          new Error(
            "Your browser does not support location access."
          )
        );
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 30000,
        }
      );
    });
  }

  // Submit preferences to Django
  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setMessage("");
    setIsSubmitting(true);

    try {
      // Copy selected preferences
      const payload = {
        ...preferences,
      };

      // Request GPS only when distance filtering is selected
      if (preferences.max_distance_km !== "") {
        const position = await getUserLocation();

        payload.user_latitude =
          position.coords.latitude;

        payload.user_longitude =
          position.coords.longitude;
      }

      // Send preferences to the recommendation API
      const response = await fetch(
        "http://127.0.0.1:8000/api/recommendations/",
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
          data.error || "Failed to get recommendations."
        );
      }

      // Pass results to the recommendation preview page
      navigate("/recommendations-preview", {
        state: {
          recommendations: data.results,
        },
      });
    } catch (error) {
      // Browser geolocation errors
      if (error.code === 1) {
        setMessage(
          "Location permission was denied. Please allow location access to use distance filtering."
        );
      } else if (error.code === 2) {
        setMessage(
          "Your location is unavailable. Please check your device location settings."
        );
      } else if (error.code === 3) {
        setMessage(
          "Getting your location took too long. Please try again."
        );
      } else {
        setMessage(
          error.message ||
            "Could not load recommendations."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-content">
      <h2>{t("preferences.title")}</h2>

      <p>{t("preferences.description")}</p>

      <form onSubmit={handleSubmit}>
        {/* Neighborhood preference */}
        <h3>Neighborhood</h3>

        <NeighborhoodFilter
          neighborhoods={neighborhoods}
          selectedNeighborhood={preferences.neighborhood}
          onChange={(value) =>
            updatePreference("neighborhood", value)
          }
        />

        {neighborhoodError && (
          <p role="alert">{neighborhoodError}</p>
        )}

        {/* Price preference */}
        <h3>{t("preferences.priceRange")}</h3>

        <label htmlFor="price">
          {t("preferences.maxPrice")}
        </label>

        <select
          id="price"
          value={preferences.max_price_level}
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

        {/* Distance preference */}
        <h3>{t("preferences.distance")}</h3>

        <label htmlFor="distance">
          {t("preferences.maxDistance")}
        </label>

        <select
          id="distance"
          value={preferences.max_distance_km}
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

          <option value="1">1 km</option>
          <option value="3">3 km</option>
          <option value="5">5 km</option>
        </select>

        {/* Amenity preferences */}
        <h3>{t("preferences.amenities")}</h3>

        <p>
          {t("preferences.amenitiesDescription")}
        </p>

        {amenities.map((amenity) => (
          <div
            key={amenity}
            style={{ marginBottom: "16px" }}
          >
            <label htmlFor={amenity}>
              {t(
                `amenityFilter.options.${amenity}`
              )}
              :{" "}
            </label>

            <select
              id={amenity}
              value={preferences.amenities[amenity]}
              onChange={(event) =>
                updateAmenity(
                  amenity,
                  event.target.value
                )
              }
            >
              <option value="no_preference">
                {t("preferences.noPreference")}
              </option>

              <option value="preferred">
                {t("preferences.preferred")}
              </option>

              <option value="required">
                {t("preferences.required")}
              </option>
            </select>
          </div>
        ))}

        {/* Food category preference */}
        <h3>{t("preferences.foodCategory")}</h3>

        <label htmlFor="food">
          {t("preferences.preferredFoodCategory")}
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

        {/* Submit preferences */}
        <div style={{ marginTop: "24px" }}>
          <button
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Loading..."
              : t("preferences.save")}
          </button>
        </div>

        {/* Display errors */}
        {message && (
          <p role="alert">{message}</p>
        )}
      </form>
    </main>
  );
}

export default Preference;
