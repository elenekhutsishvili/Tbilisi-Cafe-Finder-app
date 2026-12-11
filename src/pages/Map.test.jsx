import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import MapPage from "./Map";

// Shared mocks for Nearby Cafés and language changes.
const mocks = vi.hoisted(() => ({
  getNearbyCafes: vi.fn(),
  getNeighborhoods: vi.fn(),
  language: "en",
}));

const testCoordinates = {
  latitude: 41.7151,
  longitude: 44.8271,
};

const nearbyCafe = {
  id: 1,
  cafe_id: 1,
  name: "Tbilisi Roasters",
  neighborhood: "Marjanishvili",
  latitude: 41.72,
  longitude: 44.82,
  distance_km: 1.5,
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options = {}) => {
      const translations = {
        "map.title": "Map",
        "map.description": "Explore cafés",
        "map.showMyLocation": "Show My Location",
        "map.hideMyLocation": "Hide My Location",
        "map.locationLoading": "Finding your location...",
        "map.showNearbyCafes": "Nearby Cafés",
        "map.hideNearbyCafes": "Hide Nearby Cafés",
        "map.nearbyLoading": "Finding nearby cafés...",
        "map.nearbyError": "Could not load nearby cafés.",
        "map.nearbyTitle": "Cafés within 3 km",
        "map.noNearbyCafes": "No cafés found nearby.",
        "preferences.locationDenied": "Location denied",
        "preferences.locationUnavailable": "Location unavailable",
        "preferences.locationTimeout": "Location timed out",
        "preferences.locationUnsupported": "Location unsupported",
        "map.maxDistance": "Maximum distance",
        "map.anyDistance": "Any distance",
        "map.within1Km": "Within 1 km",
        "map.within3Km": "Within 3 km",
        "map.within5Km": "Within 5 km",
        "map.sortByDistance": "Sort by distance",
        "map.defaultSort": "Default",
        "map.nearestFirst": "Nearest first",
        "map.farthestFirst": "Farthest first",
      };

      if (key === "map.distanceAway") {
        return `${options.distance} km away`;
      }

      return translations[key] ?? key;
    },
    i18n: {
      resolvedLanguage: mocks.language,
    },
  }),
}));

vi.mock("react-router", async (importOriginal) => {
  const original = await importOriginal();

  return {
    ...original,
    useLocation: () => ({ state: null }),
  };
});

vi.mock("../services/cafeService", () => ({
  getNeighborhoods: mocks.getNeighborhoods,
  getNearbyCafes: mocks.getNearbyCafes,
}));

vi.mock("../hooks/useDebounce", () => ({
  default: (value) => value,
}));

// Interactive amenity filter mock.
vi.mock("../components/AmenityFilter", () => ({
  default: ({ selectedAmenities, onChange }) => (
    <label>
      <input
        type="checkbox"
        checked={selectedAmenities.includes("wifi")}
        onChange={(event) =>
          onChange(
            event.target.checked
              ? [...selectedAmenities, "wifi"]
              : selectedAmenities.filter(
                  (item) => item !== "wifi"
                )
          )
        }
      />
      Wi-Fi
    </label>
  ),
}));

// Interactive price filter mock.
vi.mock("../components/PriceFilter", () => ({
  default: ({ selectedMaxPrice, onChange }) => (
    <select
      aria-label="Maximum price"
      value={selectedMaxPrice}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">Any price</option>
      <option value="2">$$</option>
    </select>
  ),
}));

// Interactive neighborhood filter mock.
vi.mock("../components/NeighborhoodFilter", () => ({
  default: ({
    neighborhoods,
    selectedNeighborhood,
    onChange,
  }) => (
    <select
      aria-label="Neighborhood"
      value={selectedNeighborhood}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">All neighborhoods</option>
      {neighborhoods.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  ),
}));

// Mock Leaflet to test the page independently.
vi.mock("../components/map/CafeMap", () => ({
  default: ({
    userCoordinates,
    showUserLocation,
    selectedCafe,
    maxDistanceKm,
    distanceSortOrder,
    searchQuery,
    minRating,
    selectedAmenities,
    selectedNeighborhood,
    selectedMaxPrice,
  }) => (
    <div
      data-testid="cafe-map"
      data-max-distance={maxDistanceKm ?? "any"}
      data-distance-sort={distanceSortOrder}
      data-search-query={searchQuery}
      data-min-rating={minRating}
      data-amenities={selectedAmenities.join(",")}
      data-neighborhood={selectedNeighborhood}
      data-max-price={selectedMaxPrice}
      data-user-latitude={
        userCoordinates?.latitude ?? ""
      }
    >
      {showUserLocation && userCoordinates && (
        <div data-testid="user-location-marker">
          {userCoordinates.latitude},
          {userCoordinates.longitude}
        </div>
      )}

      {selectedCafe && (
        <div data-testid="selected-cafe">
          {selectedCafe.name}
        </div>
      )}
    </div>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();

  mocks.language = "en";
  mocks.getNeighborhoods.mockResolvedValue(["Vake"]);
  mocks.getNearbyCafes.mockResolvedValue([nearbyCafe]);

  vi.stubGlobal("navigator", {
    geolocation: {
      getCurrentPosition: vi.fn((onSuccess) => {
        onSuccess({
          coords: testCoordinates,
        });
      }),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Map user location", () => {
  it("does not request location automatically", () => {
    render(<MapPage />);

    expect(
      navigator.geolocation.getCurrentPosition
    ).not.toHaveBeenCalled();

    expect(
      screen.getByText("Show My Location")
    ).toBeTruthy();

    expect(
      screen.queryByTestId("user-location-marker")
    ).toBeNull();
  });

  it("shows user location after clicking the button", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Show My Location")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("user-location-marker")
      ).toBeTruthy();
    });

    expect(
      screen.getByTestId("user-location-marker")
        .textContent
    ).toContain("41.7151");

    expect(
      screen.getByText("Hide My Location")
    ).toBeTruthy();
  });

  it("hides the user location marker", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Show My Location")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("user-location-marker")
      ).toBeTruthy();
    });

    fireEvent.click(
      screen.getByText("Hide My Location")
    );

    expect(
      screen.queryByTestId("user-location-marker")
    ).toBeNull();
  });

  it("displays an error when permission is denied", async () => {
    navigator.geolocation.getCurrentPosition =
      vi.fn((onSuccess, onError) => {
        onError({
          code: 1,
          message: "Permission denied",
        });
      });

    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Show My Location")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("alert").textContent
      ).toContain("Location denied");
    });

    expect(
      screen.queryByTestId("user-location-marker")
    ).toBeNull();
  });
});

describe("Map nearby cafés", () => {
  it("does not fetch nearby cafés automatically", () => {
    render(<MapPage />);

    expect(
      mocks.getNearbyCafes
    ).not.toHaveBeenCalled();
  });

  it("retrieves nearby cafés after clicking the button", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Nearby Cafés")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Tbilisi Roasters")
      ).toBeTruthy();
    });

    expect(
      mocks.getNearbyCafes
    ).toHaveBeenCalledWith(
      testCoordinates,
      "en",
      3
    );

    expect(
      screen.getByText("Marjanishvili")
    ).toBeTruthy();

    expect(
      screen.getByText("1.5 km away")
    ).toBeTruthy();
  });

  it("displays a message when no cafés are nearby", async () => {
    mocks.getNearbyCafes.mockResolvedValue([]);

    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Nearby Cafés")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("No cafés found nearby.")
      ).toBeTruthy();
    });
  });

  it("displays an error when the API fails", async () => {
    mocks.getNearbyCafes.mockRejectedValue(
      new Error("Server error")
    );

    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Nearby Cafés")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("alert").textContent
      ).toContain(
        "Could not load nearby cafés."
      );
    });
  });

  it("selects a nearby café on the map", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Nearby Cafés")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Tbilisi Roasters")
      ).toBeTruthy();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Tbilisi Roasters/,
      })
    );

    expect(
      screen.getByTestId("selected-cafe")
        .textContent
    ).toBe("Tbilisi Roasters");
  });

  it("hides nearby results and clears the selection", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(
        screen.getByText("Nearby Cafés")
      );
    });

    await waitFor(() => {
      expect(
        screen.getByText("Tbilisi Roasters")
      ).toBeTruthy();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Tbilisi Roasters/,
      })
    );

    expect(
      screen.getByTestId("selected-cafe")
    ).toBeTruthy();

    fireEvent.click(
      screen.getByText("Hide Nearby Cafés")
    );

    expect(
      screen.queryByText("Tbilisi Roasters")
    ).toBeNull();

    expect(
      screen.queryByTestId("selected-cafe")
    ).toBeNull();
  });

  it("refreshes nearby cafés when the language changes", async () => {
    const { rerender } = render(<MapPage />);

    await act(async () => {
      fireEvent.click(screen.getByText("Nearby Cafés"));
    });

    await waitFor(() => {
      expect(screen.getByText("Tbilisi Roasters")).toBeTruthy();
    });

    mocks.getNearbyCafes.mockResolvedValue([
      {
        ...nearbyCafe,
        name: "თბილისი როსტერსი",
        neighborhood: "მარჯანიშვილი",
      },
    ]);

    mocks.language = "ka";

    await act(async () => {
      rerender(<MapPage />);
    });

    await waitFor(() => {
      expect(mocks.getNearbyCafes).toHaveBeenCalledWith(
        testCoordinates,
        "ka",
        3
      );
    });

    await waitFor(() => {
      expect(screen.getByText("თბილისი როსტერსი")).toBeTruthy();
    });

    expect(screen.queryByText("Tbilisi Roasters")).toBeNull();
  });

  it("fetches nearby cafés only once when opening the list", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.click(screen.getByText("Nearby Cafés"));
    });

    await waitFor(() => {
      expect(screen.getByText("Tbilisi Roasters")).toBeTruthy();
    });

    expect(mocks.getNearbyCafes).toHaveBeenCalledTimes(1);
    expect(mocks.getNearbyCafes).toHaveBeenCalledWith(
      testCoordinates,
      "en",
      3
    );
  });
});

describe("Map distance filtering and sorting", () => {
  it("does not request location automatically", () => {
    render(<MapPage />);

    expect(
      navigator.geolocation.getCurrentPosition
    ).not.toHaveBeenCalled();

    expect(
      screen.getByLabelText("Maximum distance").value
    ).toBe("any");

    expect(
      screen.getByLabelText("Sort by distance").value
    ).toBe("none");
  });

  it("supports 1, 3, and 5 km distance filters", async () => {
    render(<MapPage />);

    const distanceSelect =
      screen.getByLabelText("Maximum distance");

    await act(async () => {
      fireEvent.change(distanceSelect, {
        target: { value: "1" },
      });
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("cafe-map")
          .getAttribute("data-max-distance")
      ).toBe("1");
    });

    await act(async () => {
      fireEvent.change(distanceSelect, {
        target: { value: "3" },
      });
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-max-distance")
    ).toBe("3");

    await act(async () => {
      fireEvent.change(distanceSelect, {
        target: { value: "5" },
      });
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-max-distance")
    ).toBe("5");

    // Existing coordinates should be reused.
    expect(
      navigator.geolocation.getCurrentPosition
    ).toHaveBeenCalledTimes(1);
  });

  it("supports nearest and farthest sorting", async () => {
    render(<MapPage />);

    const sortSelect =
      screen.getByLabelText("Sort by distance");

    await act(async () => {
      fireEvent.change(sortSelect, {
        target: { value: "nearest" },
      });
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("cafe-map")
          .getAttribute("data-distance-sort")
      ).toBe("nearest");
    });

    await act(async () => {
      fireEvent.change(sortSelect, {
        target: { value: "farthest" },
      });
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-distance-sort")
    ).toBe("farthest");

    expect(
      navigator.geolocation.getCurrentPosition
    ).toHaveBeenCalledTimes(1);
  });

  it("clears the distance filter", async () => {
    render(<MapPage />);

    const distanceSelect =
      screen.getByLabelText("Maximum distance");

    await act(async () => {
      fireEvent.change(distanceSelect, {
        target: { value: "3" },
      });
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("cafe-map")
          .getAttribute("data-max-distance")
      ).toBe("3");
    });

    await act(async () => {
      fireEvent.change(distanceSelect, {
        target: { value: "any" },
      });
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-max-distance")
    ).toBe("any");
  });

  it("handles denied location permission", async () => {
    navigator.geolocation.getCurrentPosition =
      vi.fn((onSuccess, onError) => {
        onError({
          code: 1,
          message: "Permission denied",
        });
      });

    render(<MapPage />);

    await act(async () => {
      fireEvent.change(
        screen.getByLabelText("Maximum distance"),
        { target: { value: "3" } }
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("alert").textContent
      ).toContain("Location denied");
    });

    // The distance filter should remain unrestricted.
    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-max-distance")
    ).toBe("any");
  });

  it("combines distance filtering with café search", async () => {
    render(<MapPage />);

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "coffee" },
    });

    await act(async () => {
      fireEvent.change(
        screen.getByLabelText("Maximum distance"),
        { target: { value: "3" } }
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("cafe-map")
          .getAttribute("data-max-distance")
      ).toBe("3");
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-search-query")
    ).toBe("coffee");
  });

  it("can sort without showing the user marker", async () => {
    render(<MapPage />);

    await act(async () => {
      fireEvent.change(
        screen.getByLabelText("Sort by distance"),
        { target: { value: "nearest" } }
      );
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("cafe-map")
          .getAttribute("data-distance-sort")
      ).toBe("nearest");
    });

    expect(
      screen.getByTestId("cafe-map")
        .getAttribute("data-user-latitude")
    ).toBe("41.7151");

    expect(
      screen.queryByTestId("user-location-marker")
    ).toBeNull();
  });
});

describe("Map combined filtering", () => {
  it("combines rating and text search", () => {
    render(<MapPage />);

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "coffee" },
    });

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    const map = screen.getByTestId("cafe-map");

    expect(
      map.getAttribute("data-search-query")
    ).toBe("coffee");

    expect(
      map.getAttribute("data-min-rating")
    ).toBe("4");
  });

  it("combines rating, search, and distance", async () => {
    render(<MapPage />);

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "coffee" },
    });

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4.5" } }
    );

    await act(async () => {
      fireEvent.change(
        screen.getByLabelText("Maximum distance"),
        { target: { value: "3" } }
      );
    });

    await waitFor(() => {
      const map = screen.getByTestId("cafe-map");

      expect(
        map.getAttribute("data-max-distance")
      ).toBe("3");

      expect(
        map.getAttribute("data-min-rating")
      ).toBe("4.5");

      expect(
        map.getAttribute("data-search-query")
      ).toBe("coffee");
    });
  });

  it("preserves search and distance when rating is cleared", async () => {
    render(<MapPage />);

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "coffee" },
    });

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await act(async () => {
      fireEvent.change(
        screen.getByLabelText("Maximum distance"),
        { target: { value: "3" } }
      );
    });

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "" } }
    );

    await waitFor(() => {
      const map = screen.getByTestId("cafe-map");

      expect(
        map.getAttribute("data-min-rating")
      ).toBe("");

      expect(
        map.getAttribute("data-max-distance")
      ).toBe("3");

      expect(
        map.getAttribute("data-search-query")
      ).toBe("coffee");
    });
  });
});

describe("Map all filters combined", () => {
  it("preserves neighborhood, amenities, price, rating, and search", async () => {
    render(<MapPage />);

    // Wait until neighborhoods finish loading.
    await waitFor(() => {
      expect(
        screen.getByRole("option", { name: "Vake" })
      ).toBeTruthy();
    });

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.click(screen.getByLabelText("Wi-Fi"));

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "coffee" },
    });

    await waitFor(() => {
      const map = screen.getByTestId("cafe-map");

      expect(
        map.getAttribute("data-amenities")
      ).toBe("wifi");

      expect(
        map.getAttribute("data-neighborhood")
      ).toBe("Vake");

      expect(
        map.getAttribute("data-max-price")
      ).toBe("2");

      expect(
        map.getAttribute("data-min-rating")
      ).toBe("4");

      expect(
        map.getAttribute("data-search-query")
      ).toBe("coffee");
    });
  });
});
