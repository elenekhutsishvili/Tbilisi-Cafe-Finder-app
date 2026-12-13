import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  getCafes,
  getNearbyCafes,
  getAmenities,
  getFoodCategories,
  uploadCafeImages,
  getCafeById,
} from "./cafeService";

const coordinates = {
  latitude: 41.7151,
  longitude: 44.8271,
};

function mockCafeResponse(cafes) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: cafes }),
    })
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getNearbyCafes", () => {
  it("sends user coordinates and language to the API", async () => {
    mockCafeResponse([]);

    await getNearbyCafes(coordinates, "ka");

    expect(fetch).toHaveBeenCalledOnce();

    const url = new URL(fetch.mock.calls[0][0]);

    expect(url.searchParams.get("lang")).toBe("ka");

    expect(
      url.searchParams.get("user_latitude")
    ).toBe("41.7151");

    expect(
      url.searchParams.get("user_longitude")
    ).toBe("44.8271");
  });

  it("returns only cafes within 3 km", async () => {
    mockCafeResponse([
      {
        cafe_id: 1,
        name: "Nearby Cafe",
        latitude: "41.7151",
        longitude: "44.8271",
        distance_km: 1.2,
      },
      {
        cafe_id: 2,
        name: "Far Cafe",
        latitude: "41.7500",
        longitude: "44.8500",
        distance_km: 5.4,
      },
      {
        cafe_id: 3,
        name: "Boundary Cafe",
        latitude: "41.7200",
        longitude: "44.8300",
        distance_km: 3,
      },
    ]);

    const results = await getNearbyCafes(coordinates);

    expect(results).toHaveLength(2);
    expect(results.map((cafe) => cafe.id)).toEqual([
      1, 3,
    ]);
    expect(results[0].distance_km).toBe(1.2);
  });

  it("returns an empty list when no cafes are nearby", async () => {
    mockCafeResponse([
      {
        cafe_id: 1,
        name: "Distant Cafe",
        latitude: "41.8000",
        longitude: "44.9000",
        distance_km: 10,
      },
    ]);

    const results = await getNearbyCafes(coordinates);

    expect(results).toEqual([]);
  });

  it("rejects invalid coordinates", async () => {
    await expect(
      getNearbyCafes({
        latitude: 100,
        longitude: 44.8271,
      })
    ).rejects.toThrow("Valid user coordinates");

    await expect(
      getNearbyCafes(null)
    ).rejects.toThrow("Valid user coordinates");
  });

  it("rejects invalid radius values", async () => {
    await expect(
      getNearbyCafes(coordinates, "en", -3)
    ).rejects.toThrow("A valid nearby radius");
  });

  it("handles API failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
      })
    );

    await expect(
      getNearbyCafes(coordinates)
    ).rejects.toThrow("Failed to fetch cafés");
  });
});


describe("getCafes rating filtering", () => {
  it("does not send min_rating when no filter is selected", async () => {
    mockCafeResponse([]);

    await getCafes();

    const url = new URL(fetch.mock.calls[0][0]);

    expect(url.searchParams.has("min_rating")).toBe(false);
  });

  it("sends the selected minimum rating to the API", async () => {
    mockCafeResponse([]);

    await getCafes(
      [],       // Amenities
      "",       // Neighborhood
      "",       // Max price
      "",       // Search query
      "en",     // Language
      null,     // User coordinates
      "4.5"     // Minimum rating
    );

    const url = new URL(fetch.mock.calls[0][0]);

    expect(url.searchParams.get("min_rating")).toBe("4.5");
    expect(url.searchParams.get("lang")).toBe("en");
  });

  it("preserves average rating and review count in results", async () => {
    mockCafeResponse([
      {
        cafe_id: 1,
        name: "Rated Cafe",
        latitude: "41.7151",
        longitude: "44.8271",
        average_rating: "4.50",
        review_count: 2,
      },
      {
        cafe_id: 2,
        name: "Unrated Cafe",
        latitude: "41.7200",
        longitude: "44.8300",
        average_rating: null,
        review_count: 0,
      },
    ]);

    const results = await getCafes();

    expect(results[0].average_rating).toBe(4.5);
    expect(results[0].review_count).toBe(2);

    expect(results[1].average_rating).toBeNull();
    expect(results[1].review_count).toBe(0);
  });
});

describe("Cafe Creation API Services", () => {
  it("retrieves amenities in Georgian", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          count: 1,
          results: [
            {
              amenity_id: 1,
              name: "Wi-Fi",
            },
          ],
        }),
      })
    );

    const amenities = await getAmenities("ka");

    expect(amenities).toHaveLength(1);
    expect(amenities[0].amenity_id).toBe(1);

    const url = new URL(fetch.mock.calls[0][0]);

    expect(url.pathname).toBe("/api/cafes/amenities/");
    expect(url.searchParams.get("lang")).toBe("ka");
  });

  it("retrieves food categories in English", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          count: 1,
          results: [
            {
              category_id: 1,
              name: "Georgian",
            },
          ],
        }),
      })
    );

    const categories = await getFoodCategories("en");

    expect(categories).toHaveLength(1);
    expect(categories[0].name).toBe("Georgian");

    const url = new URL(fetch.mock.calls[0][0]);

    expect(url.pathname).toBe("/api/cafes/food-categories/");
    expect(url.searchParams.get("lang")).toBe("en");
  });

  it("uploads cafe images using FormData", async () => {
    localStorage.setItem("authToken", "test-token");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          cafe_id: 24,
          uploaded_count: 1,
        }),
      })
    );

    const file = new File(
      ["test image"],
      "cafe.jpg",
      { type: "image/jpeg" }
    );

    const result = await uploadCafeImages(24, [file]);

    expect(result.uploaded_count).toBe(1);

    const [url, options] = fetch.mock.calls[0];

    expect(url).toBe(
      "http://127.0.0.1:8000/api/cafes/24/images/"
    );
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe(
      "Token test-token"
    );
    expect(options.body).toBeInstanceOf(FormData);
    expect(options.body.getAll("images")).toHaveLength(1);
    expect(options.headers["Content-Type"]).toBeUndefined();

    localStorage.removeItem("authToken");
  });

  it("rejects image uploads without authentication", async () => {
    localStorage.removeItem("authToken");

    await expect(
      uploadCafeImages(24, [])
    ).rejects.toThrow("Authentication is required.");
  });

  it("handles image upload errors", async () => {
    localStorage.setItem("authToken", "test-token");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({
          error: "Invalid image.",
        }),
      })
    );

    const file = new File(
      ["invalid"],
      "invalid.jpg",
      { type: "image/jpeg" }
    );

    await expect(
      uploadCafeImages(24, [file])
    ).rejects.toThrow("Invalid image.");

    localStorage.removeItem("authToken");
  });
});

describe("Get Cafe By ID", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retrieves a cafe by ID", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          cafe_id: 5,
          name: "Test Cafe",
          latitude: "41.710000",
          longitude: "44.780000",
          average_rating: "4.5",
          review_count: 3,
          food_categories: ["Georgian", "Italian"],
        }),
      })
    );

    const cafe = await getCafeById(5, "en");

    expect(cafe.id).toBe(5);
    expect(cafe.name).toBe("Test Cafe");
    expect(cafe.latitude).toBe(41.71);
    expect(cafe.longitude).toBe(44.78);
    expect(cafe.average_rating).toBe(4.5);
    expect(cafe.food_categories).toEqual([
      "Georgian",
      "Italian",
    ]);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/5/?lang=en"
    );
  });

  it("handles a cafe that does not exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
      })
    );

    await expect(
      getCafeById(999, "en")
    ).rejects.toThrow("Cafe not found.");
  });
});
