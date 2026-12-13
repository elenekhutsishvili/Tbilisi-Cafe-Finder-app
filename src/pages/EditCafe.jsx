import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router";
import { useTranslation } from "react-i18next";

import {
  getCafeById,
  getAmenities,
  getFoodCategories,
  updateCafe,
} from "../services/cafeService";

import "./CreateCafe.css";

const INITIAL_FORM = {
  name_en: "",
  name_ka: "",
  description_en: "",
  description_ka: "",
  neighborhood_en: "",
  neighborhood_ka: "",
  address_en: "",
  address_ka: "",
  latitude: "",
  longitude: "",
  price_level: "2",
  opening_hours: "",
};

function EditCafe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const language =
    i18n.resolvedLanguage === "ka" ? "ka" : "en";

  const [formData, setFormData] =
    useState(INITIAL_FORM);
  const [amenities, setAmenities] = useState([]);
  const [foodCategories, setFoodCategories] =
    useState([]);
  const [selectedAmenities, setSelectedAmenities] =
    useState([]);
  const [selectedCategories, setSelectedCategories] =
    useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] =
    useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function getErrorMessage(
    requestError,
    fallbackKey,
    fallbackMessage
  ) {
    const message = String(
      requestError?.message || ""
    );

    const isPermissionError =
      message.toLowerCase().includes("permission") ||
      message.toLowerCase().includes("manage this café") ||
      message.toLowerCase().includes("manage this cafe");

    if (isPermissionError) {
      return t(
        "editCafe.permissionError",
        "You do not have permission to manage this café."
      );
    }

    return (
      message ||
      t(fallbackKey, fallbackMessage)
    );
  }

  useEffect(() => {
    let active = true;

    async function loadCafeData() {
      setLoading(true);
      setError("");

      try {
        const [
          cafeData,
          amenitiesData,
          categoriesData,
        ] = await Promise.all([
          getCafeById(id, language),
          getAmenities(language),
          getFoodCategories(language),
        ]);

        if (!active) {
          return;
        }

        setAmenities(amenitiesData);
        setFoodCategories(categoriesData);

        setFormData({
          name_en: cafeData.name_en || "",
          name_ka: cafeData.name_ka || "",
          description_en:
            cafeData.description_en || "",
          description_ka:
            cafeData.description_ka || "",
          neighborhood_en:
            cafeData.neighborhood_en || "",
          neighborhood_ka:
            cafeData.neighborhood_ka || "",
          address_en: cafeData.address_en || "",
          address_ka: cafeData.address_ka || "",
          latitude: cafeData.latitude ?? "",
          longitude: cafeData.longitude ?? "",
          price_level: String(
            cafeData.price_level ?? "2"
          ),
          opening_hours:
            cafeData.opening_hours || "",
        });

        const cafeAmenities = new Set(
          cafeData.amenities || []
        );

        const cafeCategories = new Set(
          cafeData.food_categories || []
        );

        const selectedAmenityIds =
          amenitiesData
            .filter((amenity) => {
              const amenityName =
                amenity.name ||
                amenity.name_en ||
                amenity.name_ka;

              return cafeAmenities.has(amenityName);
            })
            .map((amenity) => amenity.amenity_id);

        const selectedCategoryIds =
          categoriesData
            .filter((category) => {
              const categoryName =
                category.name ||
                category.name_en ||
                category.name_ka;

              return cafeCategories.has(categoryName);
            })
            .map((category) => category.category_id);

        setSelectedAmenities(selectedAmenityIds);
        setSelectedCategories(selectedCategoryIds);
      } catch (loadError) {
        if (active) {
          setError(
            getErrorMessage(
              loadError,
              "editCafe.error",
              "Could not load café information."
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadCafeData();
    }

    return () => {
      active = false;
    };
  }, [id, language, t]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleAmenity(amenityId) {
    setSelectedAmenities((previous) =>
      previous.includes(amenityId)
        ? previous.filter((id) => id !== amenityId)
        : [...previous, amenityId]
    );
  }

  function toggleCategory(categoryId) {
    setSelectedCategories((previous) =>
      previous.includes(categoryId)
        ? previous.filter((id) => id !== categoryId)
        : [...previous, categoryId]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await updateCafe(id, {
        name_en: formData.name_en,
        name_ka: formData.name_ka,
        description_en: formData.description_en,
        description_ka: formData.description_ka,
        neighborhood_en: formData.neighborhood_en,
        neighborhood_ka: formData.neighborhood_ka,
        address_en: formData.address_en,
        address_ka: formData.address_ka,
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
        price_level: Number(formData.price_level),
        opening_hours: formData.opening_hours,
        amenity_ids: selectedAmenities,
        category_ids: selectedCategories,
      });

      setSuccess(
        t(
          "editCafe.success",
          "The café was updated successfully."
        )
      );

      setTimeout(() => {
        navigate(`/cafe-details/${id}`);
      }, 1000);
    } catch (submitError) {
      setError(
        getErrorMessage(
          submitError,
          "editCafe.error",
          "Could not update the café."
        )
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="create-cafe-page">
        <section className="create-cafe-card">
          <p role="status">
            {t(
              "editCafe.loading",
              "Loading café information..."
            )}
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="create-cafe-page">
      <section className="create-cafe-card">
        <Link
          to={`/cafe-details/${id}`}
          className="create-cafe-back"
        >
          {t(
            "editCafe.back",
            "Back to café details"
          )}
        </Link>

        <h1>
          {t("editCafe.title", "Edit café")}
        </h1>

        <p className="create-cafe-description">
          {t(
            "editCafe.description",
            "Update the café information in English and Georgian."
          )}
        </p>

        {error && (
          <p
            role="alert"
            className="create-cafe-error"
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="create-cafe-success"
          >
            {success}
          </p>
        )}

        <form
          className="create-cafe-form"
          onSubmit={handleSubmit}
        >
          <div className="create-cafe-language-section">
            <h2>
              {t(
                "createCafe.englishSection",
                "English information"
              )}
            </h2>

            <label>
              {t(
                "createCafe.nameEnglish",
                "Café name in English"
              )}
              <input
                name="name_en"
                value={formData.name_en}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t(
                "createCafe.descriptionEnglish",
                "Description in English"
              )}
              <textarea
                name="description_en"
                value={formData.description_en}
                onChange={handleChange}
                rows="4"
                required
              />
            </label>

            <label>
              {t(
                "createCafe.neighborhoodEnglish",
                "Neighborhood in English"
              )}
              <input
                name="neighborhood_en"
                value={formData.neighborhood_en}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t(
                "createCafe.addressEnglish",
                "Address in English"
              )}
              <input
                name="address_en"
                value={formData.address_en}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <div className="create-cafe-language-section">
            <h2>
              {t(
                "createCafe.georgianSection",
                "Georgian information"
              )}
            </h2>

            <label>
              {t(
                "createCafe.nameGeorgian",
                "Café name in Georgian"
              )}
              <input
                name="name_ka"
                value={formData.name_ka}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t(
                "createCafe.descriptionGeorgian",
                "Description in Georgian"
              )}
              <textarea
                name="description_ka"
                value={formData.description_ka}
                onChange={handleChange}
                rows="4"
                required
              />
            </label>

            <label>
              {t(
                "createCafe.neighborhoodGeorgian",
                "Neighborhood in Georgian"
              )}
              <input
                name="neighborhood_ka"
                value={formData.neighborhood_ka}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              {t(
                "createCafe.addressGeorgian",
                "Address in Georgian"
              )}
              <input
                name="address_ka"
                value={formData.address_ka}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          <div className="create-cafe-details-section">
            <h2>
              {t(
                "createCafe.detailsSection",
                "Café details"
              )}
            </h2>

            <div className="create-cafe-grid">
              <label>
                {t(
                  "createCafe.latitude",
                  "Latitude"
                )}
                <input
                  type="number"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  step="any"
                  min="-90"
                  max="90"
                  required
                />
              </label>

              <label>
                {t(
                  "createCafe.longitude",
                  "Longitude"
                )}
                <input
                  type="number"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleChange}
                  step="any"
                  min="-180"
                  max="180"
                  required
                />
              </label>

              <label>
                {t(
                  "createCafe.priceLevel",
                  "Price level"
                )}
                <select
                  name="price_level"
                  value={formData.price_level}
                  onChange={handleChange}
                  required
                >
                  <option value="1">
                    {t(
                      "createCafe.priceAffordable",
                      "$ - Affordable"
                    )}
                  </option>

                  <option value="2">
                    {t(
                      "createCafe.priceModerate",
                      "$$ - Moderate"
                    )}
                  </option>

                  <option value="3">
                    {t(
                      "createCafe.priceExpensive",
                      "$$$ - Expensive"
                    )}
                  </option>
                </select>
              </label>

              <label>
                {t(
                  "createCafe.openingHours",
                  "Opening hours"
                )}
                <input
                  name="opening_hours"
                  value={formData.opening_hours}
                  onChange={handleChange}
                  placeholder="09:00-22:00"
                />
              </label>
            </div>
          </div>

          <div className="create-cafe-details-section">
            <h2>
              {t(
                "createCafe.amenities",
                "Amenities"
              )}
            </h2>

            <div className="create-cafe-grid">
              {amenities.map((amenity) => {
                const amenityName =
                  amenity.name ||
                  amenity.name_en ||
                  amenity.name_ka;

                return (
                  <label
                    key={amenity.amenity_id}
                  >
                    <input
                      type="checkbox"
                      checked={selectedAmenities.includes(
                        amenity.amenity_id
                      )}
                      onChange={() =>
                        toggleAmenity(
                          amenity.amenity_id
                        )
                      }
                    />
                    {amenityName}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="create-cafe-details-section">
            <h2>
              {t(
                "createCafe.foodCategories",
                "Food Categories"
              )}
            </h2>

            <div className="create-cafe-grid">
              {foodCategories.map((category) => {
                const categoryName =
                  category.name ||
                  category.name_en ||
                  category.name_ka;

                return (
                  <label
                    key={category.category_id}
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(
                        category.category_id
                      )}
                      onChange={() =>
                        toggleCategory(
                          category.category_id
                        )
                      }
                    />
                    {categoryName}
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="create-cafe-submit"
            disabled={submitting}
          >
            {submitting
              ? t("editCafe.saving", "Saving...")
              : t(
                  "editCafe.submit",
                  "Save changes"
                )}
          </button>
        </form>
      </section>
    </main>
  );
}

export default EditCafe;