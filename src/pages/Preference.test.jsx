import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from "react-router";

import Preference from "./Preference";

const mocks = vi.hoisted(() => ({
  getNeighborhoods: vi.fn(),
  getLocation: vi.fn(),
  getSavedPreferences: vi.fn(),
  savePreferences: vi.fn(),
}));

vi.mock("../services/cafeService", () => ({
  getNeighborhoods: mocks.getNeighborhoods,
}));

vi.mock("../services/preferencesService", () => ({
  getSavedPreferences: mocks.getSavedPreferences,
  savePreferences: mocks.savePreferences,
}));

vi.mock("../hooks/useGeolocation", () => ({
  default: () => ({
    getLocation: mocks.getLocation,
  }),
}));

vi.mock("../components/NeighborhoodFilter", () => ({
  default: ({
    selectedNeighborhood,
    onChange,
  }) => (
    <select
      aria-label="Neighborhood"
      value={selectedNeighborhood}
      onChange={(event) =>
        onChange(event.target.value)
      }
    >
      <option value="">All neighborhoods</option>
      <option value="Vake">Vake</option>
    </select>
  ),
}));

vi.mock("react-i18next", () => {
  const translations = {
    "preferences.title": "My preferences",
    "preferences.location": "My preferred location",
    "preferences.maxDistance": "Maximum distance",
    "preferences.priceRange": "Price range",
    "preferences.noPreference": "No Preference",
    "preferences.preferred": "Preferred",
    "preferences.required": "Required",
    "preferences.affordable": "$ - Affordable",
    "preferences.moderate": "$$ - Moderate",
    "preferences.expensive": "$$$ - Expensive",
    "preferences.wifi": "Wi-Fi",
    "preferences.preferredFoodCategory":
      "Preferred food category",
    "preferences.getRecommendations":
      "Get recommendations",
    "preferences.loading": "Loading...",
    "preferences.foodCategories.georgian": "Georgian",
    "preferences.foodCategories.asian": "Asian",
    "preferences.foodCategories.mexican": "Mexican",
    "preferences.foodCategories.italian": "Italian",
  };

  const t = (key, options) => {
    if (key === "preferences.withinKm") {
      return `${options.count} km`;
    }

    return translations[key] ??
      (typeof options === "string" ? options : key);
  };

  return {
    useTranslation: () => ({
      t,
      i18n: { resolvedLanguage: "en" },
    }),
  };
});

function RecommendationPreview() {
  const location = useLocation();

  return (
    <div data-testid="recommendation-preview">
      {JSON.stringify(location.state)}
    </div>
  );
}

function renderPreference() {
  return render(
    <MemoryRouter initialEntries={["/preferences"]}>
      <Routes>
        <Route
          path="/preferences"
          element={<Preference />}
        />
        <Route
          path="/recommendations-preview"
          element={<RecommendationPreview />}
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  mocks.getNeighborhoods.mockResolvedValue([]);
  mocks.getLocation.mockResolvedValue({
    latitude: 41.7151,
    longitude: 44.8271,
  });
  localStorage.removeItem("authToken");

  mocks.getSavedPreferences.mockResolvedValue({
    max_price_level: null,
    max_distance_km: null,
    preferred_food_category_id: null,
    amenities: {
      wifi: "no_preference",
      quiet: "no_preference",
      laptop_friendly: "no_preference",
      outdoor_seating: "no_preference",
      pet_friendly: "no_preference",
    },
  });

  mocks.savePreferences.mockImplementation(
    async (_token, preferences) => preferences
  );

  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [],
      }),
    })
  );
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("authToken");
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("User Preference Form", () => {
  it("displays the preference page heading", () => {
    renderPreference();

    expect(
      screen.getByRole("heading", {
        name: "My preferences",
      })
    ).toBeTruthy();
  });

  it("displays all nine preference dropdowns", () => {
    renderPreference();

    expect(
      screen.getAllByRole("combobox")
    ).toHaveLength(9);
  });

  it("allows users to change price and distance", async () => {
    const user = userEvent.setup();
    renderPreference();

    const priceDropdown =
      screen.getByLabelText("Price range");

    const distanceDropdown =
      screen.getByLabelText("Maximum distance");

    await user.selectOptions(priceDropdown, "2");
    await user.selectOptions(distanceDropdown, "3");

    expect(priceDropdown.value).toBe("2");
    expect(distanceDropdown.value).toBe("3");

    expect(
      within(priceDropdown).getByRole("option", {
        name: "$$ - Moderate",
        selected: true,
      })
    ).toBeTruthy();

    expect(
      within(distanceDropdown).getByRole("option", {
        name: "3 km",
        selected: true,
      })
    ).toBeTruthy();
  });

  it("allows users to select amenity preferences", async () => {
    const user = userEvent.setup();
    const { container } = renderPreference();

    const wifi = container.querySelector("#wifi");
    const quiet = container.querySelector("#quiet");
    const laptop = container.querySelector(
      "#laptop_friendly"
    );
    const outdoor = container.querySelector(
      "#outdoor_seating"
    );
    const pets = container.querySelector(
      "#pet_friendly"
    );

    await user.selectOptions(wifi, "required");
    await user.selectOptions(quiet, "preferred");
    await user.selectOptions(laptop, "preferred");
    await user.selectOptions(outdoor, "no_preference");
    await user.selectOptions(pets, "required");

    expect(wifi.value).toBe("required");
    expect(quiet.value).toBe("preferred");
    expect(laptop.value).toBe("preferred");
    expect(outdoor.value).toBe("no_preference");
    expect(pets.value).toBe("required");
  });

  it("allows users to choose a food category", async () => {
    const user = userEvent.setup();
    const { container } = renderPreference();

    const foodDropdown =
      container.querySelector("#food");

    await user.selectOptions(foodDropdown, "4");

    expect(foodDropdown.value).toBe("4");
  });

  it("navigates to recommendations after successful submission", async () => {
    const user = userEvent.setup();
    renderPreference();

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    expect(
      await screen.findByTestId(
        "recommendation-preview"
      )
    ).toBeTruthy();

    expect(fetch).toHaveBeenCalledOnce();
  });

  it("submits the correct preferences to the API", async () => {
    const user = userEvent.setup();
    const { container } = renderPreference();

    await user.selectOptions(
      container.querySelector("#price"),
      "2"
    );

    await user.selectOptions(
      container.querySelector("#distance"),
      "3"
    );

    await user.selectOptions(
      container.querySelector("#wifi"),
      "required"
    );

    await user.selectOptions(
      container.querySelector("#quiet"),
      "preferred"
    );

    await user.selectOptions(
      container.querySelector("#food"),
      "4"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    await screen.findByTestId(
      "recommendation-preview"
    );

    expect(fetch).toHaveBeenCalledOnce();

    const [url, options] = fetch.mock.calls[0];
    const payload = JSON.parse(options.body);

    expect(url).toContain(
      "/api/recommendations/?lang=en"
    );

    expect(options.method).toBe("POST");

    expect(payload).toEqual(
      expect.objectContaining({
        max_price_level: "2",
        max_distance_km: "3",
        preferred_food_category_id: "4",
        user_latitude: 41.7151,
        user_longitude: 44.8271,
        amenities: expect.objectContaining({
          wifi: "required",
          quiet: "preferred",
          laptop_friendly: "no_preference",
          outdoor_seating: "no_preference",
          pet_friendly: "no_preference",
        }),
      })
    );

    expect(
      mocks.getLocation
    ).toHaveBeenCalledOnce();
  });

  it("allows users to reset a preference to No Preference", async () => {
    const user = userEvent.setup();
    const { container } = renderPreference();

    const wifiDropdown =
      container.querySelector("#wifi");

    await user.selectOptions(
      wifiDropdown,
      "required"
    );

    expect(wifiDropdown.value).toBe("required");

    await user.selectOptions(
      wifiDropdown,
      "no_preference"
    );

    expect(wifiDropdown.value).toBe("no_preference");

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    await screen.findByTestId(
      "recommendation-preview"
    );

    const [, options] = fetch.mock.calls[0];
    const payload = JSON.parse(options.body);

    expect(payload.amenities.wifi).toBe(
      "no_preference"
    );
  });
});

describe("FR-23 Persistent User Preferences", () => {
  it("loads saved preferences for an authenticated user", async () => {
    localStorage.setItem("authToken", "test-token");

    mocks.getSavedPreferences.mockResolvedValue({
      max_price_level: 2,
      max_distance_km: 3,
      preferred_food_category_id: 4,
      amenities: {
        wifi: "required",
        quiet: "preferred",
        laptop_friendly: "no_preference",
        outdoor_seating: "no_preference",
        pet_friendly: "no_preference",
      },
    });

    const { container } = renderPreference();

    await waitFor(() => {
      expect(container.querySelector("#price").value).toBe("2");
      expect(container.querySelector("#distance").value).toBe("3");
      expect(container.querySelector("#food").value).toBe("4");
      expect(container.querySelector("#wifi").value).toBe("required");
      expect(container.querySelector("#quiet").value).toBe("preferred");
    });

    expect(mocks.getSavedPreferences).toHaveBeenCalledWith(
      "test-token"
    );
  });

  it("saves preferences before generating recommendations", async () => {
    localStorage.setItem("authToken", "test-token");

    const user = userEvent.setup();
    const { container } = renderPreference();

    await waitFor(() => {
      expect(mocks.getSavedPreferences).toHaveBeenCalled();
    });

    await user.selectOptions(
      container.querySelector("#price"),
      "2"
    );

    await user.selectOptions(
      container.querySelector("#wifi"),
      "required"
    );

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    await screen.findByTestId("recommendation-preview");

    expect(mocks.savePreferences).toHaveBeenCalledWith(
      "test-token",
      expect.objectContaining({
        max_price_level: 2,
        max_distance_km: null,
        preferred_food_category_id: null,
        amenities: expect.objectContaining({
          wifi: "required",
        }),
      })
    );

    expect(fetch).toHaveBeenCalledOnce();
  });

  it("does not save preferences for guest users", async () => {
    const user = userEvent.setup();

    renderPreference();

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    await screen.findByTestId("recommendation-preview");

    expect(mocks.getSavedPreferences).not.toHaveBeenCalled();
    expect(mocks.savePreferences).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("shows an error if saving preferences fails", async () => {
    localStorage.setItem("authToken", "test-token");

    mocks.savePreferences.mockRejectedValue(
      new Error("Could not save preferences.")
    );

    const user = userEvent.setup();

    renderPreference();

    await waitFor(() => {
      expect(mocks.getSavedPreferences).toHaveBeenCalled();
    });

    await user.click(
      screen.getByRole("button", {
        name: "Get recommendations",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveProperty(
      "textContent",
      "Could not save preferences."
    );

    expect(fetch).not.toHaveBeenCalled();
  });
});
