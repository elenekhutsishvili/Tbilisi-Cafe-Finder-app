import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { MemoryRouter } from "react-router";
import Cafe from "./Cafe";

const mocks = vi.hoisted(() => ({
  getCafes: vi.fn(),
  getNeighborhoods: vi.fn(),
}));

vi.mock("../services/cafeService", () => ({
  getCafes: mocks.getCafes,
  getNeighborhoods: mocks.getNeighborhoods,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { resolvedLanguage: "en" },
  }),
}));


vi.mock("../components/AmenityFilter", () => ({
  default: ({ selectedAmenities, onChange }) => (
    <div>
      <label>
        <input
          type="checkbox"
          checked={selectedAmenities.includes("wifi")}
          onChange={(event) => {
            const updated = event.target.checked
              ? [...selectedAmenities, "wifi"]
              : selectedAmenities.filter(
                  (amenity) => amenity !== "wifi"
                );

            onChange(updated);
          }}
        />
        Wi-Fi
      </label>

      <label>
        <input
          type="checkbox"
          checked={selectedAmenities.includes("quiet")}
          onChange={(event) => {
            const updated = event.target.checked
              ? [...selectedAmenities, "quiet"]
              : selectedAmenities.filter(
                  (amenity) => amenity !== "quiet"
                );

            onChange(updated);
          }}
        />
        Quiet Atmosphere
      </label>
    </div>
  ),
}));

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

vi.mock("../components/PriceFilter", () => ({
  default: ({ selectedMaxPrice, onChange }) => (
    <select
      aria-label="Maximum price"
      value={selectedMaxPrice}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">Any price</option>
      <option value="1">$</option>
      <option value="2">$$</option>
      <option value="3">$$$</option>
    </select>
  ),
}));

function renderBrowsePage() {
  return render(
    <MemoryRouter>
      <Cafe />
    </MemoryRouter>
  );
}

async function renderBrowsePageReady() {
  renderBrowsePage();

  // Wait until the neighborhood API has finished loading
  // and its options have appeared in the dropdown.
  await waitFor(() => {
    expect(
      screen.getByRole("option", { name: "Vake" })
    ).toBeTruthy();
  });
}

function lastCafeRequest() {
  return mocks.getCafes.mock.lastCall;
}

beforeEach(() => {
  vi.clearAllMocks();

  mocks.getCafes.mockResolvedValue([]);
  mocks.getNeighborhoods.mockResolvedValue(["Vake"]);
});

afterEach(() => {
  cleanup();
});

describe("Browse Cafes rating filtering", () => {
  it("uses Any rating by default", async () => {
    await renderBrowsePageReady();

    const ratingSelect = screen.getByLabelText(
      "map.minimumRating"
    );

    expect(ratingSelect.value).toBe("");

    await waitFor(() => {
      expect(mocks.getCafes).toHaveBeenCalled();
    });

    expect(lastCafeRequest()[6]).toBe("");
  });

  it("sends 4 when selecting 4+ stars", async () => {
    await renderBrowsePageReady();

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      expect(lastCafeRequest()[6]).toBe("4");
    });
  });

  it("updates the API request when rating changes", async () => {
    await renderBrowsePageReady();

    const ratingSelect = screen.getByLabelText(
      "map.minimumRating"
    );

    fireEvent.change(ratingSelect, {
      target: { value: "4" },
    });

    await waitFor(() => {
      expect(lastCafeRequest()[6]).toBe("4");
    });

    fireEvent.change(ratingSelect, {
      target: { value: "4.5" },
    });

    await waitFor(() => {
      expect(lastCafeRequest()[6]).toBe("4.5");
    });
  });

  it("removes the rating filter when reset", async () => {
    await renderBrowsePageReady();

    const ratingSelect = screen.getByLabelText(
      "map.minimumRating"
    );

    fireEvent.change(ratingSelect, {
      target: { value: "4" },
    });

    await waitFor(() => {
      expect(lastCafeRequest()[6]).toBe("4");
    });

    fireEvent.change(ratingSelect, {
      target: { value: "" },
    });

    await waitFor(() => {
      expect(lastCafeRequest()[6]).toBe("");
    });
  });

  it("combines rating and price filtering", async () => {
    await renderBrowsePageReady();

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4");
    });
  });
});

describe("Browse Cafes combined filtering", () => {
  it("combines neighborhood, price, and rating", async () => {
    await renderBrowsePageReady();

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4");
    });
  });

  it("preserves other filters when rating changes", async () => {
    await renderBrowsePageReady();

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    const ratingSelect = screen.getByLabelText(
      "map.minimumRating"
    );

    fireEvent.change(ratingSelect, {
      target: { value: "4" },
    });

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4");
    });

    fireEvent.change(ratingSelect, {
      target: { value: "4.5" },
    });

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4.5");
    });
  });

  it("clearing one filter preserves the others", async () => {
    await renderBrowsePageReady();

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4");
    });

    // Clear only the maximum price.
    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "" } }
    );

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("");
      expect(args[6]).toBe("4");
    });
  });
});


describe("Browse Cafes amenities and search combinations", () => {
  it("combines amenities with neighborhood, price, and rating", async () => {
    await renderBrowsePageReady();

    fireEvent.click(screen.getByLabelText("Wi-Fi"));
    fireEvent.click(screen.getByLabelText("Quiet Atmosphere"));

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("Maximum price"),
      { target: { value: "2" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[0]).toEqual(["wifi", "quiet"]);
      expect(args[1]).toBe("Vake");
      expect(args[2]).toBe("2");
      expect(args[6]).toBe("4");
    });
  });

  it("preserves filters when an amenity is removed", async () => {
    await renderBrowsePageReady();

    fireEvent.click(screen.getByLabelText("Wi-Fi"));
    fireEvent.click(screen.getByLabelText("Quiet Atmosphere"));

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("map.minimumRating"),
      { target: { value: "4" } }
    );

    await waitFor(() => {
      expect(lastCafeRequest()[0]).toEqual(["wifi", "quiet"]);
    });

    fireEvent.click(screen.getByLabelText("Quiet Atmosphere"));

    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[0]).toEqual(["wifi"]);
      expect(args[1]).toBe("Vake");
      expect(args[6]).toBe("4");
    });
  });

  it("combines text search with other active filters", async () => {
    await renderBrowsePageReady();

    fireEvent.click(screen.getByLabelText("Wi-Fi"));

    fireEvent.change(
      screen.getByLabelText("Neighborhood"),
      { target: { value: "Vake" } }
    );

    fireEvent.change(
      screen.getByLabelText("cafeSearch.label"),
      { target: { value: "Corner" } }
    );

    // Search is debounced by 300ms.
    await waitFor(() => {
      const args = lastCafeRequest();

      expect(args[0]).toEqual(["wifi"]);
      expect(args[1]).toBe("Vake");
      expect(args[3]).toBe("Corner");
    });
  });
});
