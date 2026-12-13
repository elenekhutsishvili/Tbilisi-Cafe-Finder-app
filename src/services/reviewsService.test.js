
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  getCafeReviews,
  addReview,
  updateReview,
  deleteReview,
  getModerationReviews,
  moderateReview,
} from "./reviewsService";

describe("Reviews API Service", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retrieves reviews for a cafe", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        count: 1,
        results: [
          {
            review_id: 2,
            rating: 5,
            review_text: "Great coffee!",
            is_own_review: true,
          },
        ],
      }),
    });

    const data = await getCafeReviews(1, "test-token");

    expect(data.count).toBe(1);
    expect(data.results[0].review_id).toBe(2);
    expect(data.results[0].is_own_review).toBe(true);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/1/reviews/",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("submits a review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        review_id: 2,
        rating: 5,
        review_text: "Great coffee!",
      }),
    });

    await addReview("test-token", 1, 5, "Great coffee!");

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/1/reviews/",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          rating: 5,
          review_text: "Great coffee!",
          is_anonymous: false,
        }),
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("updates an existing review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        review_id: 2,
        rating: 4,
        review_text: "Good coffee!",
      }),
    });

    const data = await updateReview("test-token", 2, {
      rating: 4,
      review_text: "Good coffee!",
    });

    expect(data.rating).toBe(4);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/",
      expect.objectContaining({
        method: "PATCH",
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("deletes a review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 204,
    });

    const data = await deleteReview("test-token", 2);

    expect(data).toBeNull();

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/",
      expect.objectContaining({
        method: "DELETE",
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("handles API errors", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({
        error: "You have already reviewed this cafe.",
      }),
    });

    await expect(
      addReview("test-token", 1, 5, "Another review")
    ).rejects.toThrow(
      "You have already reviewed this cafe."
    );
  });
  it("submits an anonymous review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        review_id: 3,
        rating: 5,
        review_text: "Great coffee!",
        is_anonymous: true,
      }),
    });

    await addReview(
      "test-token",
      1,
      5,
      "Great coffee!",
      true
    );

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/1/reviews/",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          rating: 5,
          review_text: "Great coffee!",
          is_anonymous: true,
        }),
      })
    );
  });

  it("submits a public review explicitly", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        review_id: 4,
        rating: 4,
        review_text: "",
        is_anonymous: false,
      }),
    });

    await addReview("test-token", 1, 4, "", false);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/1/reviews/",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          rating: 4,
          review_text: "",
          is_anonymous: false,
        }),
      })
    );
  });

  it("changes a public review to anonymous", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        review_id: 2,
        is_anonymous: true,
      }),
    });

    const result = await updateReview("test-token", 2, {
      is_anonymous: true,
    });

    expect(result.is_anonymous).toBe(true);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          is_anonymous: true,
        }),
      })
    );
  });

  it("changes an anonymous review to public", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        review_id: 2,
        is_anonymous: false,
      }),
    });

    const result = await updateReview("test-token", 2, {
      is_anonymous: false,
    });

    expect(result.is_anonymous).toBe(false);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          is_anonymous: false,
        }),
      })
    );
  });

});

describe("Review Moderation API Service", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retrieves active and hidden reviews for moderators", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        count: 2,
        results: [
          {
            review_id: 1,
            review_text: "Great coffee!",
            is_active: true,
          },
          {
            review_id: 2,
            review_text: "Hidden review",
            is_active: false,
          },
        ],
      }),
    });

    const data = await getModerationReviews(1, "test-token");

    expect(data.count).toBe(2);
    expect(data.results[0].is_active).toBe(true);
    expect(data.results[1].is_active).toBe(false);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/1/reviews/moderation/",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("hides a review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        review_id: 2,
        is_active: false,
      }),
    });

    const result = await moderateReview(
      "test-token",
      2,
      false
    );

    expect(result.is_active).toBe(false);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/moderate/",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          is_active: false,
        }),
        headers: expect.objectContaining({
          Authorization: "Token test-token",
        }),
      })
    );
  });

  it("restores a hidden review", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        review_id: 2,
        is_active: true,
      }),
    });

    const result = await moderateReview(
      "test-token",
      2,
      true
    );

    expect(result.is_active).toBe(true);

    expect(fetch).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/cafes/reviews/2/moderate/",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          is_active: true,
        }),
      })
    );
  });

  it("handles moderation permission errors", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        detail: "Moderator or Administrator permission is required.",
      }),
    });

    await expect(
      getModerationReviews(1, "regular-user-token")
    ).rejects.toThrow(
      "Moderator or Administrator permission is required."
    );
  });
});
