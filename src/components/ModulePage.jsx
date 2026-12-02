import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, UsersRound } from "lucide-react";
import toast from "react-hot-toast";
import { createUser, getCurrentUser, listUsers } from "../services/collegeApi.js";
import {
  downloadDocument,
  getExamMarks,
  getModuleData,
  hasLiveModule,
  markAllNotificationsRead,
  updateNotificationReadState,
  uploadDocument,
} from "../services/domainApi.js";
import { getNavItems, roles } from "../data/portalConfig.js";

function LoadingState() {
  return <div className="module-loading"><LoaderCircle className="spin" size={24} /><span>Loading live data…</span></div>;
}

function ErrorState({ error }) {
  return (
    <div className="module-error">
      <CircleAlert size={22} />
      <div><strong>Unable to load data</strong><span>{error?.response?.data?.message || error?.message || "The API request failed."}</span></div>
    </div>
  );
}

function ProfilePage() {
  const { data: user, isPending, error } = useQuery({
    queryKey: ["current-user"],
    queryFn: getCurrentUser,
  });

  if (isPending) return <LoadingState />;
  if (error) return <ErrorState error={error} />;

  const details = [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", user.role],
    ["Department", user.department || "Not assigned"],
    ["Account status", user.status],
  ];

  return (
    <div className="module-page">
      <div className="page-heading module-heading">
        <div><div className="eyebrow-label"><span className="eyebrow-line" /> ACCOUNT</div><h1>My profile</h1><p>Live information returned by the authenticated API.</p></div>
      </div>
      <section className="surface-card activity-card">
        <div className="profile-menu-heading"><span className="profile-avatar">{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{user.name}</strong><span>{user.email}</span></div></div>
        <dl className="profile-details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{String(value)}</dd></div>)}</dl>
      </section>
    </div>
  );
}

function UsersPage() {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student", department: "" });
  const queryClient = useQueryClient();
  const limit = 20;
  const { data, isPending, error } = useQuery({
    queryKey: ["users", page, limit],
    queryFn: () => listUsers({ page, limit }),
    placeholderData: (previousData) => previousData,
  });
  const createMutation = useMutation({
    mutationFn: createUser,
    onSuccess: async (createdUser) => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      setPage(1);
      setForm({ name: "", email: "", password: "", role: "student", department: "" });
      toast.success(`Created account for ${createdUser.name}`);
    },
  });

  if (isPending) return <LoadingState />;
  if (error) return <ErrorState error={error} />;

  const users = data.items || [];
  const pagination = data.pagination || { page: 1, pages: 1, total: users.length };
  const updateForm = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };
  const handleCreate = (event) => {
    event.preventDefault();
    const user = { name: form.name, email: form.email, password: form.password, role: form.role };
    if (form.department) user.department = form.department;
    createMutation.mutate(user);
  };

  return (
    <div className="module-page">
      <div className="page-heading module-heading">
        <div><div className="eyebrow-label"><span className="eyebrow-line" /> ADMINISTRATION</div><h1>User accounts</h1><p>Live user records returned by the backend.</p></div>
        <span className="record-count"><UsersRound size={15} />{pagination.total} accounts</span>
      </div>
      <section className="surface-card user-create-card">
        <div className="surface-card-heading">
          <div><h2>Create a user account</h2><p>New users can sign in as soon as the account is created.</p></div>
        </div>
        <form className="user-create-form" onSubmit={handleCreate}>
          <label className="form-field">
            <span>Name</span>
            <input name="name" value={form.name} onChange={updateForm} minLength={2} maxLength={120} required />
          </label>
          <label className="form-field">
            <span>Email address</span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateForm} required />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={updateForm}
              minLength={12}
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,}"
              title="Use at least 12 characters with lowercase, uppercase, a number, and a symbol."
              required
            />
          </label>
          <label className="form-field">
            <span>Role</span>
            <select name="role" value={form.role} onChange={updateForm} required>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span>Department ID <i>(optional)</i></span>
            <input
              name="department"
              value={form.department}
              onChange={updateForm}
              pattern="[0-9a-fA-F]{24}"
              title="Enter a 24-character MongoDB department ID."
              maxLength={24}
            />
          </label>
          <div className="user-create-actions">
            <p className="user-create-help">Passwords must be at least 12 characters and include uppercase, lowercase, a number, and a symbol.</p>
            <button className="button button-primary" type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating account…" : "Create account"}
            </button>
          </div>
          {createMutation.error && (
            <p className="field-error" role="alert">
              {createMutation.error.response?.data?.message || createMutation.error.message || "Unable to create the account."}
            </p>
          )}
        </form>
      </section>
      <section className="surface-card data-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Department</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="primary-cell">{user.name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{user.status}</td>
                  <td>{user.department || "—"}</td>
                </tr>
              ))}
              {users.length === 0 && <tr><td className="empty-table-cell" colSpan={5}>No users returned by the API.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> · {pagination.total} accounts</span>
          <div className="pagination">
            <button className="pagination-button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <button className="pagination-button" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

function getRecords(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data.items)) return data.items;
  if (data.overview && typeof data.overview === "object") return [data.overview];
  if (data.performance && typeof data.performance === "object") return [data.performance];

  const list = Object.entries(data).find(([, value]) => Array.isArray(value));
  if (list) return list[1];
  return [data];
}

function formatCell(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return `${value.length} records`;
  if (typeof value === "object") {
    const label = value.name || value.title || value.email || value._id;
    return label ? String(label) : `${Object.keys(value).length} fields`;
  }
  return String(value);
}

function RecordTable({ data, emptyMessage, renderActions }) {
  const records = getRecords(data);
  const columns = records.length
    ? Object.keys(records[0]).filter((key) => !["__v", "history"].includes(key)).slice(0, 7)
    : [];
  const showActions = Boolean(renderActions);

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => <th key={column}>{column.replace(/([A-Z])/g, " $1")}</th>)}
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {records.map((record, index) => (
            <tr key={record._id || record.id || index}>
              {columns.map((column, columnIndex) => (
                <td className={columnIndex === 0 ? "primary-cell" : ""} key={column}>
                  {formatCell(record[column])}
                </td>
              ))}
              {showActions && <td>{renderActions(record)}</td>}
            </tr>
          ))}
          {records.length === 0 && (
            <tr><td className="empty-table-cell" colSpan={Math.max(columns.length + Number(showActions), 1)}>{emptyMessage}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ExamMarksPanel({ examId }) {
  const { data, isPending, error } = useQuery({
    queryKey: ["exam-marks", examId],
    queryFn: () => getExamMarks(examId),
    enabled: Boolean(examId),
  });

  if (!examId) return <p className="module-hint">Choose an examination to load its marks from the API.</p>;
  if (isPending) return <LoadingState />;
  if (error) return <ErrorState error={error} />;
  return <RecordTable data={data} emptyMessage="No marks are available for this examination." />;
}

function ConnectedModulePage({ roleId, moduleId, title }) {
  const [page, setPage] = useState(1);
  const [selectedFile, setSelectedFile] = useState(null);
  const [category, setCategory] = useState("other");
  const [selectedExamId, setSelectedExamId] = useState("");
  const queryClient = useQueryClient();
  const queryKey = ["module-data", roleId, moduleId, page];
  const { data: sections, isPending, error } = useQuery({
    queryKey,
    queryFn: () => getModuleData(moduleId, roleId, { page, limit: 20 }),
    placeholderData: (previousData) => previousData,
  });

  const refreshModule = () => queryClient.invalidateQueries({ queryKey: ["module-data", roleId, moduleId] });
  const markReadMutation = useMutation({
    mutationFn: ({ id, isRead }) => updateNotificationReadState(id, isRead),
    onSuccess: refreshModule,
    onError: (mutationError) => toast.error(mutationError.response?.data?.message || "Unable to update notification."),
  });
  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      await refreshModule();
      toast.success("Notifications marked as read");
    },
    onError: (mutationError) => toast.error(mutationError.response?.data?.message || "Unable to update notifications."),
  });
  const uploadMutation = useMutation({
    mutationFn: () => uploadDocument(selectedFile, category),
    onSuccess: async (documentRecord) => {
      await refreshModule();
      setSelectedFile(null);
      toast.success(`Uploaded ${documentRecord.originalName}`);
    },
    onError: (mutationError) => toast.error(mutationError.response?.data?.message || "Unable to upload the document."),
  });

  if (isPending) return <LoadingState />;
  if (error) return <ErrorState error={error} />;

  const firstSection = sections?.[0];
  const pagination = firstSection?.data?.pagination;
  const resultPage = moduleId === "results" && roleId !== "student";
  const examRecords = resultPage ? getRecords(firstSection?.data) : [];
  const notificationsPage = moduleId === "notifications";
  const documentsPage = moduleId === "documents";

  const handleUpload = (event) => {
    event.preventDefault();
    if (!selectedFile) {
      toast.error("Choose a document to upload.");
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("The selected document exceeds the 10 MB limit.");
      return;
    }
    uploadMutation.mutate();
  };

  const handleDownload = async (documentRecord) => {
    try {
      const file = await downloadDocument(documentRecord._id);
      const url = URL.createObjectURL(file);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = documentRecord.originalName || "document";
      link.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      toast.error(downloadError.response?.data?.message || "Unable to download the document.");
    }
  };

  return (
    <div className="module-page">
      <div className="page-heading module-heading">
        <div>
          <div className="eyebrow-label"><span className="eyebrow-line" /> LIVE BACKEND DATA</div>
          <h1>{title}</h1>
          <p>Records below are loaded directly from the authenticated CollegeMS API.</p>
        </div>
        {pagination && <span className="record-count">{pagination.total} records</span>}
      </div>

      {documentsPage && (
        <section className="surface-card user-create-card">
          <div className="surface-card-heading">
            <div><h2>Upload a private document</h2><p>PDF, JPEG, PNG, or DOCX · maximum 10 MB</p></div>
          </div>
          <form className="user-create-form" onSubmit={handleUpload}>
            <label className="form-field">
              <span>Document</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                required
              />
            </label>
            <label className="form-field">
              <span>Category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {["academic", "admission", "certificate", "employment", "finance", "identity", "other"]
                  .map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <div className="user-create-actions">
              <p className="user-create-help">The server verifies file content and enforces the private-storage access policy.</p>
              <button className="button button-primary" type="submit" disabled={uploadMutation.isPending}>
                {uploadMutation.isPending ? "Uploading…" : "Upload document"}
              </button>
            </div>
          </form>
        </section>
      )}

      {notificationsPage && (
        <div className="module-heading-actions">
          <button
            className="button button-secondary"
            type="button"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
          >
            {markAllMutation.isPending ? "Updating…" : "Mark all as read"}
          </button>
        </div>
      )}

      {resultPage && examRecords.length > 0 && (
        <section className="surface-card user-create-card">
          <label className="form-field">
            <span>Examination marks</span>
            <select
              value={selectedExamId}
              onChange={(event) => setSelectedExamId(event.target.value)}
            >
              <option value="">Select an examination</option>
              {examRecords.map((exam) => (
                <option key={exam._id} value={exam._id}>{exam.title || exam._id}</option>
              ))}
            </select>
          </label>
          <ExamMarksPanel examId={selectedExamId} />
        </section>
      )}

      {(sections || []).map((item) => (
        <section className="surface-card data-card" key={item.path}>
          <div className="surface-card-heading">
            <div><h2>{item.title}</h2></div>
          </div>
          <RecordTable
            data={item.data}
            emptyMessage={`No ${item.title.toLowerCase()} returned by the API.`}
            renderActions={documentsPage
              ? (record) => (
                <button className="pagination-button" type="button" onClick={() => handleDownload(record)}>
                  Download
                </button>
              )
              : notificationsPage
                ? (record) => (
                  <button
                    className="pagination-button"
                    type="button"
                    disabled={markReadMutation.isPending || !record._id}
                    onClick={() => markReadMutation.mutate({ id: record._id, isRead: !record.isRead })}
                  >
                    {record.isRead ? "Mark unread" : "Mark read"}
                  </button>
                )
                : undefined}
          />
        </section>
      ))}

      {pagination && (
        <div className="table-footer">
          <span>Page <strong>{pagination.page}</strong> of <strong>{Math.max(pagination.pages, 1)}</strong> · {pagination.total} records</span>
          <div className="pagination">
            <button className="pagination-button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <button className="pagination-button" disabled={page >= pagination.pages} onClick={() => setPage((value) => value + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ModulePage({ roleId, moduleId }) {
  const navItem = getNavItems(roleId).find((item) => item.id === moduleId);
  const title = navItem?.label || moduleId;

  if (moduleId === "profile") return <ProfilePage />;
  if (moduleId === "users" && roleId === "admin") return <UsersPage />;
  if (hasLiveModule(moduleId, roleId)) {
    return <ConnectedModulePage roleId={roleId} moduleId={moduleId} title={title} />;
  }

  return (
    <div className="module-page">
      <div className="page-heading module-heading">
        <div><div className="eyebrow-label"><span className="eyebrow-line" /> BACKEND API REQUIRED</div><h1>{title}</h1><p>This feature is not connected to a live backend endpoint.</p></div>
      </div>
      <div className="module-error">
        <CircleAlert size={22} />
        <div>
          <strong>No API available for this feature</strong>
          <span>Nothing is loaded or saved locally. Implement and document this module's backend endpoints before enabling it.</span>
          <a href="/api-docs" target="_blank" rel="noreferrer">Review available backend endpoints</a>
        </div>
      </div>
    </div>
  );
}
