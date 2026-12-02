import axios from "axios";

let accessToken = null;
let refreshPromise = null;

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api/v1",
  withCredentials: true,
  headers: { Accept: "application/json" },
});

export function setAccessToken(token) {
  accessToken = token;
}

export function clearAccessToken() {
  accessToken = null;
}

function notifySessionExpired() {
  clearAccessToken();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("college-auth-expired"));
  }
}

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const csrfResponse = await apiClient.get("/auth/csrf", { skipAuthRefresh: true });
      const csrfToken = csrfResponse.data?.data?.csrfToken;
      if (!csrfToken) throw new Error("The API did not return a CSRF token");

      const response = await apiClient.post(
        "/auth/refresh",
        {},
        { headers: { "X-CSRF-Token": csrfToken }, skipAuthRefresh: true },
      );
      const token = response.data?.data?.accessToken;
      if (!token) throw new Error("The API did not return an access token");
      setAccessToken(token);
      return token;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isUnauthorized = error.response?.status === 401;
    if (
      !config ||
      !isUnauthorized ||
      config._retried ||
      config.skipAuthRefresh ||
      config.url?.includes("/auth/login")
    ) {
      return Promise.reject(error);
    }

    config._retried = true;
    try {
      await refreshAccessToken();
      return apiClient(config);
    } catch (refreshError) {
      notifySessionExpired();
      return Promise.reject(refreshError);
    }
  },
);
