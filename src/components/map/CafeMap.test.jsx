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
    render,
    screen,
    waitFor,
} from "@testing-library/react";

import { MemoryRouter } from "react-router";
import CafeMap from "./CafeMap";

const mocks = vi.hoisted(() => ({
  getCafes: vi.fn(),
}));

vi.mock("../../services/cafeService", () => ({
  getCafes: mocks.getCafes,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key) => key,
  }),
}));

// Replace Leaflet components with simple test elements.
vi.mock("react-leaflet", () => {
  const BaseLayer = ({ children }) => (
    <div>{children}</div>
  );

  const LayersControl = Object.assign(
    ({ children }) => <div>{children}</div>,
    { BaseLayer }
  );

  return {
    MapContainer: ({ children }) => (
      <div data-testid="map">{children}</div>
    ),
    TileLayer: () => null,
    Marker: ({ children, position }) => (
      <div
        data-testid="cafe-marker"
        data-position={position.join(",")}
      >
        {children}
      </div>
    ),
    Popup: ({ children }) => <div>{children}</div>,
    CircleMarker: ({ children }) => (
      <div>{children}</div>
    ),
    LayersControl,
    useMap: () => ({
      setView: vi.fn(),
    }),
  };
});

vi.mock("./leafletIcons.js", () => ({
  cafeMarkerIcon: {},
}));

const cafes = [
  {
    id: 1,
    name: "Rustaveli Brew",
    neighborhood: "Rustaveli",
    latitude: 41.7,
    longitude: 44.8,
    distance_km: 1,
  },
  {
    id: 2,
    name: "Vake Corner",
    neighborhood: "Vake",
    latitude: 41.71,
    longitude: 44.81,
    distance_km: 2,
  },
  {
    id: 3,
    name: "Old Town Coffee House",
    neighborhood: "Old Tbilisi",
    latitude: 41.72,
    longitude: 44.82,
    distance_km: 3,
  },
];

function renderCafeMap(props = {}) {
  return render(
    <MemoryRouter>
      <CafeMap {...props} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCafes.mockResolvedValue(cafes);
});

afterEach(() => {
  cleanup();
});

describe("CafeMap result synchronization", () => {
    it("displays a marker for every returned cafe", async () => {
        renderCafeMap();

        await waitFor(() => {
        expect(
            screen.getAllByTestId("cafe-marker")
        ).toHaveLength(3);
        });

        expect(
        screen.getByText("Rustaveli Brew")
        ).toBeTruthy();

        expect(
        screen.getByText("Vake Corner")
        ).toBeTruthy();

        expect(
        screen.getByText("Old Town Coffee House")
        ).toBeTruthy();
    });

    it("updates markers when search results change", async () => {
        const { rerender } = renderCafeMap({
        searchQuery: "coffee",
        });

        await waitFor(() => {
        expect(
            screen.getAllByTestId("cafe-marker")
        ).toHaveLength(3);
        });

        // The next API response contains only Vake Corner.
        mocks.getCafes.mockResolvedValue([cafes[1]]);

        rerender(
        <MemoryRouter>
            <CafeMap searchQuery="corner" />
        </MemoryRouter>
        );

        await waitFor(() => {
        expect(
            screen.getAllByTestId("cafe-marker")
        ).toHaveLength(1);
        });

        expect(
        screen.getByTestId("cafe-marker").textContent
        ).toContain("Vake Corner");

        expect(
        screen.queryByText("Rustaveli Brew")
        ).toBeNull();

        expect(
        screen.queryByText("Old Town Coffee House")
        ).toBeNull();
    });


    it("restores markers when a filter is cleared", async () => {
    mocks.getCafes.mockResolvedValueOnce([cafes[1]]);

    const { rerender } = renderCafeMap({
        selectedNeighborhood: "Vake",
    });

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(1);
    });

    // Clearing the filter returns all cafés.
    mocks.getCafes.mockResolvedValue(cafes);

    rerender(
        <MemoryRouter>
        <CafeMap selectedNeighborhood="" />
        </MemoryRouter>
    );

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(3);
    });

    expect(mocks.getCafes).toHaveBeenLastCalledWith(
        [],
        "",
        "",
        "",
        "en",
        null,
        ""
    );
    });

    it("removes all markers when no cafes match", async () => {
    const { rerender } = renderCafeMap();

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(3);
    });

    mocks.getCafes.mockResolvedValue([]);

    rerender(
        <MemoryRouter>
        <CafeMap minRating="5" />
        </MemoryRouter>
    );

    await waitFor(() => {
        expect(
        screen.queryAllByTestId("cafe-marker")
        ).toHaveLength(0);
    });

    expect(mocks.getCafes).toHaveBeenLastCalledWith(
        [],
        "",
        "",
        "",
        "en",
        null,
        "5"
    );
    });

    it("preserves active filters when another filter changes", async () => {
    const { rerender } = renderCafeMap({
        selectedNeighborhood: "Vake",
        minRating: "4",
    });

    await waitFor(() => {
        expect(mocks.getCafes).toHaveBeenCalled();
    });

    mocks.getCafes.mockClear();
    mocks.getCafes.mockResolvedValue([cafes[1]]);

    rerender(
        <MemoryRouter>
        <CafeMap
            selectedNeighborhood="Vake"
            minRating="4.5"
        />
        </MemoryRouter>
    );

    await waitFor(() => {
        expect(mocks.getCafes).toHaveBeenCalledWith(
        [],
        "Vake",
        "",
        "",
        "en",
        null,
        "4.5"
        );
    });

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(1);
    });
    });


    it("ignores outdated API responses after rapid filter changes", async () => {
    let resolveOldRequest;

    // Keep the first request pending.
    mocks.getCafes.mockImplementationOnce(
        () =>
        new Promise((resolve) => {
            resolveOldRequest = resolve;
        })
    );

    const { rerender } = renderCafeMap({
        minRating: "3",
    });

    await waitFor(() => {
        expect(mocks.getCafes).toHaveBeenCalledTimes(1);
    });

    // The newer request returns only Vake Corner.
    mocks.getCafes.mockResolvedValue([cafes[1]]);

    rerender(
        <MemoryRouter>
        <CafeMap minRating="4.5" />
        </MemoryRouter>
    );

    await waitFor(() => {
        expect(mocks.getCafes).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(1);
    });

    expect(
        screen.getByTestId("cafe-marker").textContent
    ).toContain("Vake Corner");

    // The old request finally finishes with three cafés.
    resolveOldRequest(cafes);

    // Allow React to process the resolved promise.
    await act(async () => {
        await Promise.resolve();
    });

    // The newer result must remain visible.
    expect(
        screen.getAllByTestId("cafe-marker")
    ).toHaveLength(1);

    expect(
        screen.getByTestId("cafe-marker").textContent
    ).toContain("Vake Corner");

    expect(
        screen.queryByText("Rustaveli Brew")
    ).toBeNull();
    });

    it("keeps map markers and cafe cards synchronized", async () => {
    mocks.getCafes.mockResolvedValue([cafes[1]]);

    renderCafeMap({
        selectedNeighborhood: "Vake",
    });

    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(1);
    });

    const markers = screen.getAllByTestId("cafe-marker");
    const cards = document.querySelectorAll(".map-cafe-card");

    expect(cards).toHaveLength(markers.length);

    expect(markers[0].textContent).toContain("Vake Corner");
    expect(cards[0].textContent).toContain("Vake Corner");

    expect(screen.queryByText("Rustaveli Brew")).toBeNull();
    });

    it("removes outdated markers and displays an error when the API fails", async () => {
    const { rerender } = renderCafeMap();

    // Initially, all three cafés are displayed.
    await waitFor(() => {
        expect(
        screen.getAllByTestId("cafe-marker")
        ).toHaveLength(3);
    });

    // Simulate an API failure after changing the rating filter.
    mocks.getCafes.mockRejectedValue(
        new Error("Server error")
    );

    rerender(
        <MemoryRouter>
        <CafeMap minRating="4.5" />
        </MemoryRouter>
    );

    // The error should be displayed.
    await waitFor(() => {
        expect(
        screen.getByRole("alert").textContent
        ).toContain("mapControls.error");
    });

    // Previously displayed markers must be removed.
    expect(
        screen.queryAllByTestId("cafe-marker")
    ).toHaveLength(0);
    });

});
