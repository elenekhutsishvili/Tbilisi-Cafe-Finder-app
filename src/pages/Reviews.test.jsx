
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
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router";

import Reviews from "./Reviews";

const mocks = vi.hoisted(() => ({
  getCafeReviews: vi.fn(),
  addReview: vi.fn(),
  updateReview: vi.fn(),
  deleteReview: vi.fn(),
  getModerationReviews: vi.fn(),
  moderateReview: vi.fn(),
  getCurrentUser: vi.fn(),
}));

vi.mock("../services/reviewsService", () => ({
  getCafeReviews: mocks.getCafeReviews,
  addReview: mocks.addReview,
  updateReview: mocks.updateReview,
  deleteReview: mocks.deleteReview,
  getModerationReviews: mocks.getModerationReviews,
  moderateReview: mocks.moderateReview,
}));

vi.mock("../services/authService", () => ({
  getCurrentUser: mocks.getCurrentUser,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, fallback) =>
      typeof fallback === "string" ? fallback : key,
    i18n: { resolvedLanguage: "en" },
  }),
}));

const publicReview = {
  review_id: 10,
  cafe_id: 1,
  rating: 4,
  review_text: "Good coffee!",
  reviewer: "Nino",
  is_own_review: false,
  is_active: true,
};

const hiddenReview = {
  review_id: 11,
  cafe_id: 1,
  rating: 2,
  review_text: "Hidden review",
  reviewer: "Test User",
  is_own_review: false,
  is_active: false,
};

function renderPage() {
  return render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/reviews",
          state: {
            cafe: {
              id: 1,
              name: "Test Cafe",
            },
          },
        },
      ]}
    >
      <Routes>
        <Route path="/reviews" element={<Reviews />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Reviews Moderation", () => {
  beforeEach(() => {
    localStorage.setItem("authToken", "test-token");

    mocks.getCurrentUser.mockResolvedValue({
      role: "Moderator",
    });

    mocks.getCafeReviews.mockResolvedValue({
      count: 1,
      results: [{ ...publicReview }],
    });

    mocks.getModerationReviews.mockResolvedValue({
      count: 2,
      results: [
        { ...publicReview },
        { ...hiddenReview },
      ],
    });

    mocks.moderateReview.mockImplementation(
      async (token, reviewId, isActive) => ({
        review_id: reviewId,
        is_active: isActive,
      })
    );
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem("authToken");
    vi.clearAllMocks();
  });

  it("hides moderation controls from regular users", async () => {
    mocks.getCurrentUser.mockResolvedValue({
      role: "Regular User",
    });

    renderPage();

    await screen.findByText("Good coffee!");

    expect(
      screen.queryByRole("button", {
        name: "Manage Reviews",
      })
    ).toBeNull();
  });

  it("shows Manage Reviews for moderators", async () => {
    renderPage();

    expect(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    ).toBeTruthy();
  });

  it("shows Manage Reviews for administrators", async () => {
    mocks.getCurrentUser.mockResolvedValue({
      role: "Administrator",
    });

    renderPage();

    expect(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    ).toBeTruthy();
  });

  it("loads active and hidden reviews in moderation mode", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    );

    expect(await screen.findByText("Hidden review")).toBeTruthy();

    expect(mocks.getModerationReviews).toHaveBeenCalledWith(
      1,
      "test-token"
    );

    expect(screen.getByText("Hidden")).toBeTruthy();
  });

  it("hides a review and updates its status", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    );

    await user.click(
      await screen.findByRole("button", {
        name: "Hide Review",
      })
    );

    await waitFor(() => {
      expect(mocks.moderateReview).toHaveBeenCalledWith(
        "test-token",
        10,
        false
      );
    });

    expect(screen.getAllByText("Hidden")).toHaveLength(2);
  });

  it("restores a hidden review", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    );

    await user.click(
      await screen.findByRole("button", {
        name: "Restore Review",
      })
    );

    await waitFor(() => {
      expect(mocks.moderateReview).toHaveBeenCalledWith(
        "test-token",
        11,
        true
      );
    });

    expect(screen.getAllByText("Visible")).toHaveLength(2);
  });

  it("returns to public reviews without hidden reviews", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    );

    await screen.findByText("Hidden review");

    await user.click(
      screen.getByRole("button", {
        name: "Back to Public Reviews",
      })
    );

    await waitFor(() => {
      expect(
        screen.queryByText("Hidden review")
      ).toBeNull();
    });

    expect(screen.getByText("Good coffee!")).toBeTruthy();
  });

  it("displays moderation API errors", async () => {
    const user = userEvent.setup();

    mocks.getModerationReviews.mockRejectedValue(
      new Error("Could not load moderation reviews.")
    );

    renderPage();

    await user.click(
      await screen.findByRole("button", {
        name: "Manage Reviews",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveProperty(
      "textContent",
      "Could not load moderation reviews."
    );
  });
});

describe("Optional Review Comments", () => {
  beforeEach(() => {
    localStorage.setItem("authToken", "test-token");

    mocks.getCurrentUser.mockResolvedValue({
      role: "Regular User",
    });

    mocks.getCafeReviews.mockResolvedValue({
      count: 0,
      results: [],
    });

    mocks.addReview.mockResolvedValue({
      review_id: 20,
      rating: 5,
      review_text: "",
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem("authToken");
    vi.clearAllMocks();
  });

  it("allows submitting a rating without a comment", async () => {
    const user = userEvent.setup();

    renderPage();

    const submitButton = await screen.findByRole("button", {
      name: /submit/i,
    });

    await user.click(submitButton);

    await waitFor(() => {
      expect(mocks.addReview).toHaveBeenCalledWith(
        "test-token",
        1,
        5,
        "",
        false
      );
    });
  });

  it("allows removing a comment when editing a review", async () => {
    const user = userEvent.setup();

    mocks.getCafeReviews.mockResolvedValue({
      count: 1,
      results: [
        {
          ...publicReview,
          is_own_review: true,
        },
      ],
    });

    mocks.updateReview.mockResolvedValue({
      review_id: 10,
      rating: 4,
      review_text: "",
    });

    renderPage();

    await screen.findByText("Good coffee!");

    await user.click(
      screen.getByRole("button", {
        name: /edit/i,
      })
    );

    const commentInput = screen.getByDisplayValue("Good coffee!");

    await user.clear(commentInput);

    await user.click(
      screen.getByRole("button", {
        name: /save/i,
      })
    );

    await waitFor(() => {
      expect(mocks.updateReview).toHaveBeenCalledWith(
        "test-token",
        10,
        {
          rating: 4,
          review_text: "",
          is_anonymous: false,
        }
      );
    });
  });
});

describe("Anonymous Reviews", () => {
  beforeEach(() => {
    localStorage.setItem("authToken", "test-token");

    mocks.getCurrentUser.mockResolvedValue({
      role: "Regular User",
    });

    mocks.getCafeReviews.mockResolvedValue({
      count: 0,
      results: [],
    });

    mocks.addReview.mockResolvedValue({
      review_id: 20,
      rating: 5,
      review_text: "",
      is_anonymous: true,
    });
  });

  afterEach(() => {
    cleanup();
    localStorage.removeItem("authToken");
    vi.clearAllMocks();
  });

  it("allows submitting an anonymous review", async () => {
    const user = userEvent.setup();

    renderPage();

    const checkbox = screen.getByLabelText("Post anonymously");
    await user.click(checkbox);

    expect(checkbox.checked).toBe(true);

    await user.click(
      await screen.findByRole("button", {
        name: /submit/i,
      })
    );

    await waitFor(() => {
      expect(mocks.addReview).toHaveBeenCalledWith(
        "test-token",
        1,
        5,
        "",
        true
      );
    });
  });

  it("resets anonymity after submitting a review", async () => {
    const user = userEvent.setup();

    renderPage();

    const checkbox = screen.getByLabelText("Post anonymously");

    await user.click(checkbox);

    expect(checkbox.checked).toBe(true);

    await user.click(
      await screen.findByRole("button", {
        name: /submit/i,
      })
    );

    await waitFor(() => {
      expect(checkbox.checked).toBe(false);
    });
  });

  it("allows changing a public review to anonymous", async () => {
    const user = userEvent.setup();

    mocks.getCafeReviews.mockResolvedValue({
      count: 1,
      results: [
        {
          ...publicReview,
          is_own_review: true,
          is_anonymous: false,
        },
      ],
    });

    mocks.updateReview.mockResolvedValue({
      review_id: 10,
      rating: 4,
      review_text: "Good coffee!",
      is_anonymous: true,
    });

    renderPage();

    await screen.findByText("Good coffee!");

    await user.click(
      screen.getByRole("button", {
        name: /edit/i,
      })
    );

    const checkbox = document.getElementById("edit-anonymous-10");

    await user.click(checkbox);

    expect(checkbox.checked).toBe(true);

    await user.click(
      screen.getByRole("button", {
        name: /save/i,
      })
    );

    await waitFor(() => {
      expect(mocks.updateReview).toHaveBeenCalledWith(
        "test-token",
        10,
        {
          rating: 4,
          review_text: "Good coffee!",
          is_anonymous: true,
        }
      );
    });
  });

  it("allows changing an anonymous review to public", async () => {
    const user = userEvent.setup();

    mocks.getCafeReviews.mockResolvedValue({
      count: 1,
      results: [
        {
          ...publicReview,
          reviewer: "Anonymous User",
          is_own_review: true,
          is_anonymous: true,
        },
      ],
    });

    mocks.updateReview.mockResolvedValue({
      review_id: 10,
      rating: 4,
      review_text: "Good coffee!",
      is_anonymous: false,
    });

    renderPage();

    await screen.findByText("Good coffee!");

    await user.click(
      screen.getByRole("button", {
        name: /edit/i,
      })
    );

    const checkbox = document.getElementById("edit-anonymous-10");

    expect(checkbox.checked).toBe(true);

    await user.click(checkbox);

    expect(checkbox.checked).toBe(false);

    await user.click(
      screen.getByRole("button", {
        name: /save/i,
      })
    );

    await waitFor(() => {
      expect(mocks.updateReview).toHaveBeenCalledWith(
        "test-token",
        10,
        {
          rating: 4,
          review_text: "Good coffee!",
          is_anonymous: false,
        }
      );
    });
  });
});
