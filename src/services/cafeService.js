const API_BASE_URL = "http://127.0.0.1:8000/api";

function normalizeLanguage(language) {
  return language === "ka" ? "ka" : "en";
}

export async function getCafes(
  selectedAmenities = [],
  selectedNeighborhood = "",
  selectedMaxPrice = "",
  searchQuery = "",
  language = "en",
  userCoordinates = null,
  minrating = null
) {
  const params = new URLSearchParams();

  params.set("lang", normalizeLanguage(language));

  // Include user coordinates when available.
  if (userCoordinates) {
    const { latitude, longitude } = userCoordinates;

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      params.set("user_latitude", String(latitude));
      params.set("user_longitude", String(longitude));
    }
  }

  // Neighborhood filter.
  if (selectedNeighborhood) {
    params.set("neighborhood", selectedNeighborhood);
  }

  // Café search.
  if (searchQuery.trim()) {
    params.set("search", searchQuery.trim());
  }

  // Amenity filters.
  if (selectedAmenities.length > 0) {
    params.set("amenities", selectedAmenities.join(","));
  }

  // Price filter.
  if (selectedMaxPrice !== "") {
    params.set("max_price", selectedMaxPrice);
  }

  // Minimum average rating filter.
  if (minrating !== null && minrating !== "") {
    params.set("min_rating", String(minrating));
  }

  const queryString = params.toString();
  const url = `${API_BASE_URL}/cafes/?${queryString}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch cafés");
  }

  const data = await response.json();

  if (!Array.isArray(data.results)) {
    throw new Error("Invalid café data received");
  }


  return data.results.map((cafe) => ({
    ...cafe,
    id: cafe.cafe_id,
    latitude: Number(cafe.latitude),
    longitude: Number(cafe.longitude),
    distance_km:
      cafe.distance_km == null
        ? null
        : Number(cafe.distance_km),
    average_rating:
      cafe.average_rating == null
        ? null
        : Number(cafe.average_rating),
    review_count: Number(cafe.review_count ?? 0),
  }));
}

// Retrieve cafés for the interactive map.
export async function getCafesForMap(
  selectedAmenities = [],
  selectedNeighborhood = "",
  selectedMaxPrice = "",
  searchQuery = "",
  language = "en",
  userCoordinates = null,
  minrating = null
) {
  return getCafes(
    selectedAmenities,
    selectedNeighborhood,
    selectedMaxPrice,
    searchQuery,
    language,
    userCoordinates,
    minrating
  );
}

// Retrieve neighborhoods in the selected language.
export async function getNeighborhoods(language = "en") {
  const params = new URLSearchParams({
    lang: normalizeLanguage(language),
  });

  const response = await fetch(
    `${API_BASE_URL}/cafes/neighborhoods/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch neighborhoods");
  }

  const data = await response.json();

  if (!Array.isArray(data.neighborhoods)) {
    throw new Error("Invalid neighborhood data received");
  }

  return data.neighborhoods;
}

// Retrieve cafés within a fixed radius of the user's location.
export async function getNearbyCafes(
  userCoordinates,
  language = "en",
  radiusKm = 3
) {
  if (
    !userCoordinates ||
    !Number.isFinite(userCoordinates.latitude) ||
    !Number.isFinite(userCoordinates.longitude) ||
    userCoordinates.latitude < -90 ||
    userCoordinates.latitude > 90 ||
    userCoordinates.longitude < -180 ||
    userCoordinates.longitude > 180
  ) {
    throw new Error("Valid user coordinates are required.");
  }

  if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
    throw new Error("A valid nearby radius is required.");
  }

  const cafes = await getCafes(
    [],
    "",
    "",
    "",
    language,
    userCoordinates
  );

  return cafes.filter(
    (cafe) =>
      Number.isFinite(cafe.distance_km) &&
      cafe.distance_km <= radiusKm
  );
}

export async function createCafe(cafeData) {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/create/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify(cafeData),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    const errorMessage =
      data.detail ||
      data.error ||
      "Could not create café.";

    throw new Error(errorMessage);
  }

  return data;
}

export async function getAmenities(language = "en") {
  const params = new URLSearchParams({
    lang: normalizeLanguage(language),
  });

  const response = await fetch(
    `${API_BASE_URL}/cafes/amenities/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch amenities.");
  }

  const data = await response.json();

  if (!Array.isArray(data.results)) {
    throw new Error("Invalid amenities data received.");
  }

  return data.results;
}

export async function getFoodCategories(language = "en") {
  const params = new URLSearchParams({
    lang: normalizeLanguage(language),
  });

  const response = await fetch(
    `${API_BASE_URL}/cafes/food-categories/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch food categories.");
  }

  const data = await response.json();

  if (!Array.isArray(data.results)) {
    throw new Error("Invalid food categories data received.");
  }

  return data.results;
}

export async function uploadCafeImages(cafeId, files) {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const formData = new FormData();

  for (const file of files) {
    formData.append("images", file);
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/${cafeId}/images/`,
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.detail ||
      "Could not upload café images."
    );
  }

  return data;
}

export async function getCafeById(cafeId, language = "en") {
  const params = new URLSearchParams({
    lang: normalizeLanguage(language),
  });

  const response = await fetch(
    `${API_BASE_URL}/cafes/${cafeId}/?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "Cafe not found."
        : "Could not load cafe details."
    );
  }

  const cafe = await response.json();

  return {
    ...cafe,
    id: cafe.cafe_id,
    latitude: Number(cafe.latitude),
    longitude: Number(cafe.longitude),
    average_rating:
      cafe.average_rating == null
        ? null
        : Number(cafe.average_rating),
    review_count: Number(cafe.review_count ?? 0),
  };
}

export async function updateCafe(cafeId, cafeData) {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/${cafeId}/update/`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify(cafeData),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
        data.error ||
        "Could not update café."
    );
  }

  return data;
}


export async function deactivateCafe(cafeId) {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/${cafeId}/deactivate/`,
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
        data.error ||
        "Could not deactivate café."
    );
  }

  return data;
}


export async function reactivateCafe(cafeId) {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/${cafeId}/reactivate/`,
    {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
        data.error ||
        "Could not reactivate café."
    );
  }

  return data;
}

export async function getManagedCafes() {
  const token = localStorage.getItem("authToken");

  if (!token) {
    throw new Error("Authentication is required.");
  }

  const response = await fetch(
    `${API_BASE_URL}/cafes/management/`,
    {
      method: "GET",
      headers: {
        Authorization: `Token ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail ||
        data.error ||
        "Could not load café management data."
    );
  }

  return data.results || data;
}

