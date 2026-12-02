import { apiClient } from "./apiClient.js";
import { getCsrfToken } from "./collegeApi.js";

const pageSize = 20;

function section(title, path, options = {}) {
  return { title, path, ...options };
}

export function getModuleSections(moduleId, roleId) {
  if (moduleId === "students") {
    if (["hod", "admission_officer"].includes(roleId)) {
      return [section("Enrollment records", "/enrollments")];
    }
    if (["admin", "principal", "vice_principal", "hr_officer"].includes(roleId)) {
      return [section("Student accounts", "/users", { params: { role: "student" } })];
    }
  }

  if (moduleId === "teachers") {
    if (["hod", "teacher"].includes(roleId)) {
      return [section("Teaching assignments", "/teaching-assignments")];
    }
    if (["admin", "principal", "vice_principal", "hr_officer"].includes(roleId)) {
      return [section("Teacher accounts", "/users", { params: { role: "teacher" } })];
    }
  }

  const singleSections = {
    departments: [section("Departments", "/departments")],
    courses: [section("Courses", "/courses")],
    classes: [section("Class sections", "/classes")],
    attendance: roleId === "student"
      ? [section("My attendance", "/attendance/mine")]
      : roleId === "teacher"
        ? [
          section("Attendance sessions", "/attendance/sessions"),
          section("My teaching assignments", "/teaching-assignments"),
        ]
        : [section("Attendance sessions", "/attendance/sessions")],
    examinations: [section("Examinations", "/exams")],
    results: [
      section(
        roleId === "student" ? "My published results" : "Examinations",
        roleId === "student" ? "/results/mine" : "/exams",
      ),
    ],
    invoices: [section("Invoices", "/invoices")],
    payments: [section("Payment claims", "/payments")],
    fees: [section("Fee structures", "/fee-structures")],
    admissions: [section("Admission applications", "/admissions/applications")],
    employees: [section("Employee profiles", "/employees")],
    leave: roleId === "student" ? [] : [section("Leave requests", "/leave-requests")],
    reports: roleId === "hod"
      ? [section("Department performance", "/management/department-performance", { paginated: false })]
      : ["admin", "principal", "vice_principal"].includes(roleId)
        ? [section("Institution overview", "/management/overview", { paginated: false })]
        : [],
    complaints: [section("Complaints", "/campus/complaints")],
    events: [section("Events", "/campus/events")],
    announcements: [section("Announcements", "/campus/announcements")],
    notifications: [
      section("Notifications", "/notifications"),
      section("Unread count", "/notifications/unread-count", { paginated: false }),
    ],
    documents: [section("Documents", "/documents")],
    "audit-log": [section("Audit events", "/audit-logs")],
  };

  if (moduleId === "approvals") {
    if (["admin", "principal", "vice_principal"].includes(roleId)) {
      return [
        section("Admission applications", "/admissions/applications"),
        section("Leave requests", "/leave-requests"),
        section("Complaints", "/campus/complaints"),
      ];
    }
    if (roleId === "hod") {
      return [
        section("Leave requests", "/leave-requests"),
        section("Department complaints", "/campus/complaints"),
      ];
    }
  }

  if (moduleId === "library") {
    return [
      section("Library items", "/campus/library/items"),
      section("Library loans", "/campus/library/loans"),
    ];
  }
  if (moduleId === "transport") {
    return [
      section("Transport routes", "/campus/transport/routes"),
      section("Transport assignments", "/campus/transport/assignments"),
    ];
  }
  if (moduleId === "inventory") {
    return [
      section("Inventory items", "/campus/inventory/items"),
      section("Inventory movements", "/campus/inventory/movements"),
    ];
  }

  return singleSections[moduleId] || [];
}

export function hasLiveModule(moduleId, roleId) {
  return getModuleSections(moduleId, roleId).length > 0;
}

async function getSectionData(sectionConfig, { page = 1, limit = pageSize, departmentId } = {}) {
  const params = { ...sectionConfig.params };
  if (sectionConfig.paginated !== false) {
    params.page = page;
    params.limit = limit;
  }
  if (sectionConfig.path === "/management/department-performance" && departmentId) {
    params.departmentId = departmentId;
  }
  const response = await apiClient.get(sectionConfig.path, { params });
  return {
    title: sectionConfig.title,
    path: sectionConfig.path,
    data: response.data.data,
  };
}

export async function getModuleData(moduleId, roleId, options = {}) {
  const sections = getModuleSections(moduleId, roleId);
  if (!sections.length) {
    throw new Error("No live backend endpoint is available for this module and role.");
  }
  return Promise.all(sections.map((item) => getSectionData(item, options)));
}

const dashboardEndpoints = {
  student: { label: "My published results", path: "/results/mine" },
  teacher: { label: "My teaching assignments", path: "/teaching-assignments" },
  principal: { label: "Institution overview", path: "/management/overview" },
  vice_principal: { label: "Institution overview", path: "/management/overview" },
  hod: { label: "Department performance", path: "/management/department-performance" },
  admission_officer: { label: "Admission applications", path: "/admissions/applications" },
  accountant: { label: "Payment claims", path: "/payments" },
  hr_officer: { label: "Employee profiles", path: "/employees" },
  exam_officer: { label: "Examinations", path: "/exams" },
  admin: { label: "Institution overview", path: "/management/overview" },
};

export async function getDashboardSnapshot(roleId) {
  const endpoint = dashboardEndpoints[roleId];
  if (!endpoint) throw new Error("No live dashboard endpoint is available for this role.");
  const paginated = !endpoint.path.startsWith("/management/");
  const response = await apiClient.get(endpoint.path, {
    params: paginated ? { page: 1, limit: 5 } : undefined,
  });
  return { label: endpoint.label, data: response.data.data };
}

export async function getExamMarks(examId, { page = 1, limit = pageSize } = {}) {
  const response = await apiClient.get(`/exams/${encodeURIComponent(examId)}/marks`, {
    params: { page, limit },
  });
  return response.data.data;
}

async function csrfHeaders() {
  return { "X-CSRF-Token": await getCsrfToken() };
}

export async function updateNotificationReadState(notificationId, isRead) {
  const response = await apiClient.patch(
    `/notifications/${encodeURIComponent(notificationId)}`,
    { isRead },
    { headers: await csrfHeaders() },
  );
  return response.data.data.notification;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.patch(
    "/notifications/read-all",
    {},
    { headers: await csrfHeaders() },
  );
  return response.data.data;
}

export async function uploadDocument(file, category) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("category", category);
  const response = await apiClient.post("/documents", formData, {
    headers: await csrfHeaders(),
  });
  return response.data.data.document;
}

export async function downloadDocument(documentId) {
  const response = await apiClient.get(
    `/documents/${encodeURIComponent(documentId)}/download`,
    { responseType: "blob" },
  );
  return response.data;
}

export async function reviewPayment(invoiceId, paymentId, action, reason = "") {
  const suffix = action === "verify" ? "verify" : "reject";
  const response = await apiClient.patch(
    `/payments/${encodeURIComponent(invoiceId)}/${encodeURIComponent(paymentId)}/${suffix}`,
    action === "verify" ? {} : { reason },
    { headers: await csrfHeaders() },
  );
  return response.data.data;
}

export async function reviewApplication(applicationId, status, note = "") {
  const response = await apiClient.patch(
    `/admissions/applications/${encodeURIComponent(applicationId)}/review`,
    { status, note },
    { headers: await csrfHeaders() },
  );
  return response.data.data;
}

export async function reviewLeaveRequest(requestId, status, reason) {
  const response = await apiClient.patch(
    `/leave-requests/${encodeURIComponent(requestId)}/review`,
    { status, reason },
    { headers: await csrfHeaders() },
  );
  return response.data.data;
}

export async function changeExamStatus(examId, action) {
  const response = await apiClient.patch(
    `/exams/${encodeURIComponent(examId)}/${action}`,
    {},
    { headers: await csrfHeaders() },
  );
  return response.data.data;
}

export async function getClassEnrollments(classSectionId) {
  const response = await apiClient.get("/enrollments", {
    params: { classSectionId, page: 1, limit: 100 },
  });
  return response.data.data;
}

export async function createAttendanceSession(input) {
  const response = await apiClient.post("/attendance/sessions", input, {
    headers: await csrfHeaders(),
  });
  return response.data.data.session;
}
