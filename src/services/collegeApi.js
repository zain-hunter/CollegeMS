import { apiClient, refreshAccessToken } from "./apiClient.js";

export async function login(credentials) {
  const response = await apiClient.post("/auth/login", credentials, { skipAuthRefresh: true });
  return response.data.data;
}

export async function getCsrfToken() {
  const response = await apiClient.get("/auth/csrf", { skipAuthRefresh: true });
  return response.data.data.csrfToken;
}

export async function refreshSession() {
  const accessToken = await refreshAccessToken();
  return { accessToken };
}

export async function getCurrentUser() {
  const response = await apiClient.get("/auth/me");
  return response.data.data.user;
}

export async function logout() {
  const csrfToken = await getCsrfToken();
  await apiClient.post("/auth/logout", {}, {
    headers: { "X-CSRF-Token": csrfToken },
    skipAuthRefresh: true,
  });
}

export async function getHealth() {
  const response = await apiClient.get("/health", { skipAuthRefresh: true });
  return response.data.data;
}

export async function listUsers({ page = 1, limit = 20 }) {
  const response = await apiClient.get("/users", { params: { page, limit } });
  return response.data.data;
}

export async function createUser(user) {
  const csrfToken = await getCsrfToken();
  const response = await apiClient.post("/users", user, {
    headers: { "X-CSRF-Token": csrfToken },
  });
  return response.data.data.user;
}
