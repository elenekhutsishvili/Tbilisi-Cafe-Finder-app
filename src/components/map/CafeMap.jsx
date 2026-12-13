import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  LayersControl,
  useMap,
} from "react-leaflet";

import { useTranslation } from "react-i18next";
import { getCafes } from "../../services/cafeService";
import { filterAndSortByDistance } from "../../utils/distanceUtils";

import "leaflet/dist/leaflet.css";
import "./CafeMap.css";
import { cafeMarkerIcon } from "./leafletIcons.js";

const TBILISI_CENTER = [41.7151, 44.8271];
const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_API_KEY;

function FocusSelectedCafe({ cafe }) {
  const map = useMap();

  useEffect(() => {
    if (!cafe) {
      return;
    }

    const latitude = Number(cafe.latitude);
    const longitude = Number(cafe.longitude);

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      map.setView([latitude, longitude], 16);
    }
  }, [cafe, map]);

  return null;
}


function FocusUserLocation({ coordinates, enabled }) {
  const map = useMap();

  const latitude = coordinates?.latitude;
  const longitude = coordinates?.longitude;

  useEffect(() => {
    if (
      !enabled ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return;
    }

    map.setView([latitude, longitude], 15);
  }, [map, latitude, longitude, enabled]);

  return null;
}


export default function CafeMap({
  selectedAmenities = [],
  selectedNeighborhood = "",
  selectedMaxPrice = "",
  selectedCafe = null,
  searchQuery = "",
  language = "en",
  userCoordinates = null,
  showUserLocation = false,
  maxDistanceKm = null,
  distanceSortOrder = "none",
  minRating = "",
}) {
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [cafes, setCafes] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError(false);

      try {
        const loadedCafes = await getCafes(
          selectedAmenities,
          selectedNeighborhood,
          selectedMaxPrice,
          searchQuery,
          language,
          userCoordinates,
          minRating
        );

        if (!Array.isArray(loadedCafes)) {
          throw new Error("Invalid café data");
        }

        if (active) {
          setCafes(loadedCafes);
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

    loadData();

    return () => {
      active = false;
    };
  }, [
    selectedAmenities,
    selectedNeighborhood,
    selectedMaxPrice,
    searchQuery,
    language,
    userCoordinates,
    minRating,
  ]);

  const validCafes = cafes.filter((cafe) => {
    const latitude = Number(cafe.latitude);
    const longitude = Number(cafe.longitude);

    return (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  });


  const displayedCafes = filterAndSortByDistance(
    validCafes,
    maxDistanceKm,
    distanceSortOrder
  );


  return (
    <div className="map-wrapper">
      {loading && (
        <p role="status">
          {t("mapControls.loading")}
        </p>
      )}

      {error && (
        <p role="alert">
          {t("mapControls.error")}
        </p>
      )}

      <MapContainer
        center={TBILISI_CENTER}
        zoom={13}
        className="cafe-map"
      >
        <FocusSelectedCafe cafe={selectedCafe} />


        <FocusUserLocation
          coordinates={userCoordinates}
          enabled={showUserLocation && !selectedCafe}
        />

        {showUserLocation && userCoordinates && (
          <CircleMarker
            center={[
              userCoordinates.latitude,
              userCoordinates.longitude,
            ]}
            radius={9}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: "#2563eb",
              fillOpacity: 1,
            }}
          >
            <Popup>{t("map.yourLocation")}</Popup>
          </CircleMarker>
        )}


        <LayersControl position="topright">
          <LayersControl.BaseLayer
            checked
            name={t("mapControls.styles.standard")}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>

          <LayersControl.BaseLayer
            name={t("mapControls.styles.humanitarian")}
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors, Humanitarian OpenStreetMap Team"
              url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>

          {MAPTILER_KEY && (
            <LayersControl.BaseLayer
              name={t("mapControls.styles.satellite")}
            >
              <TileLayer
                url={`https://api.maptiler.com/maps/satellite-v4/{z}/{x}/{y}.jpg?key=${MAPTILER_KEY}`}
                attribution='&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a>'
                tileSize={512}
                zoomOffset={-1}
                maxZoom={20}
              />
            </LayersControl.BaseLayer>
          )}

          <LayersControl.BaseLayer
            name={t("mapControls.styles.terrain")}
          >
            <TileLayer
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              attribution="Map data: © OpenStreetMap contributors | Map style: © OpenTopoMap"
              maxNativeZoom={17}
              maxZoom={19}
            />
          </LayersControl.BaseLayer>
        </LayersControl>


{displayedCafes.map((cafe) => {
  const cafeId = cafe.id ?? cafe.cafe_id;

  return (
    <Marker
      key={cafeId}
      position={[
        cafe.latitude,
        cafe.longitude,
      ]}
      icon={cafeMarkerIcon}
    >
      <Popup>
        <div className="map-marker-popup">
          <h3>{cafe.name}</h3>

          <p>
            {t("cafe.location")}:{" "}
            {cafe.neighborhood}
          </p>

          <Link
            to={`/cafe-details/${cafeId}`}
            state={{ cafe }}
            className="details-button"
          >
            {t("cafe.details")}
          </Link>
        </div>
      </Popup>
    </Marker>
  );
})}

      </MapContainer>

     {(searchQuery.trim() !== "" ||
        selectedAmenities.length > 0 ||
        selectedNeighborhood !== "" ||
        selectedMaxPrice !== "" ||
        minRating !== "" ||
        maxDistanceKm !== null ||
        distanceSortOrder !== "none") && (
          <section className="map-cafe-list">
          {loading ? (
            <p role="status">
              {t("mapControls.loading")}
            </p>
          ) : !error && displayedCafes.length > 0 ? (
              displayedCafes.map((cafe) => (
              <article
                className="map-cafe-card"
                key={cafe.id ?? cafe.cafe_id}
              >
                <img
                  src={
                    cafe.image_url ||
                    "/cafe-image.jpg"
                  }
                  alt={cafe.name}
                />

                <h2>{cafe.name}</h2>

                <p>
                  {t("cafe.location")}:{" "}
                  {cafe.neighborhood}
                </p>

                {Number.isFinite(cafe.distance_km) && (
                  <p className="map-cafe-distance">
                    {t("map.distanceAway", {
                      distance: cafe.distance_km,
                    })}
                  </p>
                )}

                <p className="map-rating">
  {cafe.average_rating == null ? (
    t("cafe.noRating")
  ) : (
    <>
      <span className="map-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={
              star <=
              Math.round(
                Number(cafe.average_rating)
              )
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

                <Link
                  to={`/cafe-details/${
                    cafe.id ?? cafe.cafe_id
                  }`}
                  state={{ cafe }}
                  className="details-button"
                >
                  {t("cafe.details")}
                </Link>
              </article>
            ))
          ) : !error ? (
              <p>
                {maxDistanceKm !== null
                  ? t("map.noCafesWithinDistance")
                  : t("cafe.noResults")}
              </p>
          ) : null}
        </section>
      )}
    </div>
  );
}