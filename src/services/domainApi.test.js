import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient, clearAccessToken } from "./apiClient.js";
import { getDashboardSnapshot, getModuleData, getModuleSections, hasLiveModule } from "./domainApi.js";

afterEach(() => {
  vi.restoreAllMocks();
  clearAccessToken();
});

describe("CollegeMS domain API contracts", () => {
  it("uses the student-only published-results endpoint with server pagination", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { success: true, data: { items: [], pagination: { page: 2, limit: 10, total: 0 } } },
    });

    await getModuleData("results", "student", { page: 2, limit: 10 });

    expect(get).toHaveBeenCalledWith("/results/mine", { params: { page: 2, limit: 10 } });
  });

  it("uses department-scoped analytics for HODs and institution overview for principals", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { success: true, data: { performance: {} } },
    });

    await getModuleData("reports", "hod");
    await getModuleData("reports", "principal");

    expect(get).toHaveBeenNthCalledWith(1, "/management/department-performance", {
      params: {},
    });
    expect(get).toHaveBeenNthCalledWith(2, "/management/overview", {
      params: {},
    });
  });

  it("loads the role-specific dashboard from its documented API endpoint", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({
      data: { success: true, data: { overview: { studentCount: 12 } } },
    });

    await expect(getDashboardSnapshot("admin")).resolves.toEqual({
      label: "Institution overview",
      data: { overview: { studentCount: 12 } },
    });
    expect(get).toHaveBeenCalledWith("/management/overview", { params: undefined });
  });

  it("uses department enrollments for HOD student views and leaves missing APIs unavailable", () => {
    expect(getModuleSections("students", "hod")[0].path).toBe("/enrollments");
    expect(hasLiveModule("system-settings", "admin")).toBe(false);
    expect(hasLiveModule("timetable", "teacher")).toBe(false);
  });
});
