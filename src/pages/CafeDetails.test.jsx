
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
    render,
    screen,
} from "@testing-library/react";

import {
    MemoryRouter,
    Route,
    Routes,
} from "react-router";

import CafeDetails from "./CafeDetails";
const mocks = vi.hoisted(() => ({
    getCafeById: vi.fn(),
}));

vi.mock("../services/cafeService", () => ({
    getCafeById: mocks.getCafeById,
}));

vi.mock("../services/favoritesService", () => ({
    getFavorites: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
}));

vi.mock("react-i18next", () => ({
    useTranslation: () => ({
        t: (key, fallback) =>
            typeof fallback === "string" ? fallback : key,
        i18n: { resolvedLanguage: "en" },
    }),
}));

const testCafe = {
    id: 1,
    cafe_id: 1,
    name: "Test Cafe",
    description: "A nice cafe.",
    neighborhood: "Vake",
    address: "Test Street",
    latitude: 41.71,
    longitude: 44.78,
    price_level: 2,
    opening_hours: "09:00-22:00",
    amenities: ["Wi-Fi"],
    food_categories: ["Georgian", "Italian"],
    average_rating: 4.5,
    image_urls: [],
};

function renderPage(cafe = testCafe) {
    return render(
        <MemoryRouter
            initialEntries={[
                {
                    pathname: "/cafe-details/1",
                    state: { cafe },
                },
            ]}
        >
            <Routes>
                <Route
                    path="/cafe-details/:id"
                    element={<CafeDetails />}
                />
            </Routes>
        </MemoryRouter>
    );
}

describe("Cafe Details Food Categories", () => {
    beforeEach(() => {
        mocks.getCafeById.mockResolvedValue({
            ...testCafe,
        });
    });
    afterEach(() => {
        cleanup();
        localStorage.removeItem("authToken");
        vi.clearAllMocks();
    });

    it("displays food categories", async () => {
        renderPage();

        expect(await screen.findByText("Georgian")).toBeTruthy();
        expect(await screen.findByText("Italian")).toBeTruthy();
    });

    it("handles cafes without food categories", async () => {
        mocks.getCafeById.mockResolvedValue({
            ...testCafe,
            food_categories: [],
        });

        renderPage({
            ...testCafe,
            food_categories: [],
        });

        expect(
            await screen.findByText("Food Categories")
        ).toBeTruthy();

        expect(screen.queryByText("Georgian")).toBeNull();
        expect(screen.queryByText("Italian")).toBeNull();
    });
});

describe("Cafe Details Direct URL Loading", () => {
  beforeEach(() => {
    mocks.getCafeById.mockResolvedValue({
      ...testCafe,
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem("authToken");
    vi.clearAllMocks();
  });

  it("loads cafe details without navigation state", async () => {
    render(
      <MemoryRouter initialEntries={["/cafe-details/1"]}>
        <Routes>
          <Route
            path="/cafe-details/:id"
            element={<CafeDetails />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Test Cafe")
    ).toBeTruthy();

    expect(mocks.getCafeById).toHaveBeenCalledWith(
      "1",
      "en"
    );

    expect(screen.getByText("Georgian")).toBeTruthy();
    expect(screen.getByText("Italian")).toBeTruthy();
  });

  it("shows an error when a cafe does not exist", async () => {
    mocks.getCafeById.mockRejectedValue(
      new Error("Cafe not found.")
    );

    render(
      <MemoryRouter initialEntries={["/cafe-details/999"]}>
        <Routes>
          <Route
            path="/cafe-details/:id"
            element={<CafeDetails />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Cafe not found.")
    ).toBeTruthy();

    expect(mocks.getCafeById).toHaveBeenCalledWith(
      "999",
      "en"
    );
  });

  it("handles cafe API errors", async () => {
    mocks.getCafeById.mockRejectedValue(
      new Error("Could not load cafe details.")
    );

    render(
      <MemoryRouter initialEntries={["/cafe-details/1"]}>
        <Routes>
          <Route
            path="/cafe-details/:id"
            element={<CafeDetails />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText("Could not load cafe details.")
    ).toBeTruthy();
  });
});
