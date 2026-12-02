import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient, clearAccessToken } from "./apiClient.js";
import { createUser, getCurrentUser, listUsers, login, logout, refreshSession } from "./collegeApi.js";

afterEach(() => {
  vi.restoreAllMocks();
  clearAccessToken();
});

describe("CollegeMS API contract", () => {
  it("sends login credentials to the documented login endpoint", async () => {
    const credentials = { email: "student@example.edu", password: "example-password" };
    vi.spyOn(apiClient, "post").mockResolvedValue({
      data: { success: true, data: { accessToken: "access", user: { role: "student" } } },
    });

    await login(credentials);

    expect(apiClient.post).toHaveBeenCalledWith("/auth/login", credentials, { skipAuthRefresh: true });
  });

  it("uses the CSRF cookie token for refresh and never returns a refresh token to the UI", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { data: { csrfToken: "csrf-value" } },
    });
    vi.spyOn(apiClient, "post").mockResolvedValue({
      data: { data: { accessToken: "rotated-access" } },
    });

    await expect(refreshSession()).resolves.toEqual({ accessToken: "rotated-access" });
    expect(apiClient.get).toHaveBeenCalledWith("/auth/csrf", { skipAuthRefresh: true });
    expect(apiClient.post).toHaveBeenCalledWith("/auth/refresh", {}, {
      headers: { "X-CSRF-Token": "csrf-value" },
      skipAuthRefresh: true,
    });
  });

  it("reads the current user from the backend response envelope", async () => {
    const user = { _id: "user-id", role: "teacher" };
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { success: true, data: { user } },
    });

    await expect(getCurrentUser()).resolves.toEqual(user);
    expect(apiClient.get).toHaveBeenCalledWith("/auth/me");
  });

  it("uses server-side pagination for user listing", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { success: true, data: { items: [], pagination: { page: 2, limit: 20, total: 0, pages: 0 } } },
    });

    await listUsers({ page: 2, limit: 20 });

    expect(apiClient.get).toHaveBeenCalledWith("/users", { params: { page: 2, limit: 20 } });
  });

  it("requests a CSRF token before creating an account", async () => {
    const userInput = {
      name: "New student",
      email: "new-student@example.edu",
      password: "A-Strong-Password1",
      role: "student",
    };
    const user = { _id: "user-id", ...userInput };
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { data: { csrfToken: "csrf-value" } },
    });
    vi.spyOn(apiClient, "post").mockResolvedValue({
      data: { success: true, data: { user } },
    });

    await expect(createUser(userInput)).resolves.toEqual(user);
    expect(apiClient.get).toHaveBeenCalledWith("/auth/csrf", { skipAuthRefresh: true });
    expect(apiClient.post).toHaveBeenCalledWith("/users", userInput, {
      headers: { "X-CSRF-Token": "csrf-value" },
    });
  });

  it("requests a CSRF token before logout", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { data: { csrfToken: "csrf-value" } },
    });
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: { success: true } });

    await logout();

    expect(apiClient.post).toHaveBeenCalledWith("/auth/logout", {}, {
      headers: { "X-CSRF-Token": "csrf-value" },
      skipAuthRefresh: true,
    });
  });
});
