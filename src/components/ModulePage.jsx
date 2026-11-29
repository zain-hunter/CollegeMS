import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, ClipboardList, FilePlus2, LoaderCircle, MoreHorizontal, Pencil,
  Plus, Search, SlidersHorizontal, Trash2, UsersRound, X,
} from "lucide-react";
import toast from "react-hot-toast";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { isReadOnlyForRole, moduleDefinitions } from "../data/portalConfig.js";
import { deleteRecord, listRecords, resetDemoData, saveRecord, updateRecords } from "../services/mockApi.js";

const pageSize = 7;

function formatCell(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number" && value > 999) return value.toLocaleString();
  return String(value);
}

function StatusBadge({ value }) {
  const normalized = String(value).toLowerCase();
  const tone = ["active", "present", "paid", "published", "verified", "approved", "resolved", "success", "available", "ready", "processed"].some((part) => normalized.includes(part))
    ? "success"
    : ["pending", "review", "grading", "scheduled", "open", "new", "draft", "in progress", "low stock"].some((part) => normalized.includes(part))
      ? "warning"
      : ["absent", "declined", "overdue", "inactive", "cancelled", "maintenance", "on hold"].some((part) => normalized.includes(part))
        ? "danger"
        : "neutral";
  return <span className={`status-badge ${tone}`}><i />{value}</span>;
}

function makeSchema(fields) {
  return z.object(Object.fromEntries(fields.map(([name, label, type, required]) => [
    name,
    z.string().trim().superRefine((value, context) => {
      if (required && !value) context.addIssue({ code: z.ZodIssueCode.custom, message: `${label} is required` });
      if (value && type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid email address" });
      }
      if (value && type === "number" && !Number.isFinite(Number(value))) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid number" });
      }
    }),
  ])));
}

function RecordDialog({ definition, record, onClose, onSave, saving }) {
  const formSchema = useMemo(() => makeSchema(definition.fields), [definition.fields]);
  const defaults = useMemo(() => Object.fromEntries(definition.fields.map(([name]) => [name, record?.[name] === undefined ? "" : String(record[name])])), [definition.fields, record]);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: defaults,
  });

  useEffect(() => reset(defaults), [defaults, reset]);

  useEffect(() => {
    const handleEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="record-dialog" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title">
        <div className="dialog-heading">
          <div><span className="dialog-icon"><FilePlus2 size={19} /></span><div><h2 id="record-dialog-title">{record ? "Edit record" : "Add a record"}</h2><p>{record ? `Update details in ${definition.title}.` : `Create a new item in ${definition.title}.`}</p></div></div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button>
        </div>
        <form className="record-form" onSubmit={handleSubmit(onSave)}>
          <div className="form-grid">
            {definition.fields.map(([name, label, type, required, options]) => (
              <label className="form-field" key={name}>
                <span>{label}{required && <i> *</i>}</span>
                {type === "select" ? (
                  <span className="select-shell">
                    <select {...register(name)} aria-invalid={Boolean(errors[name])}>
                      <option value="">Select {label.toLowerCase()}</option>
                      {(options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                    </select><ChevronDown size={15} />
                  </span>
                ) : (
                  <input type={type || "text"} {...register(name)} aria-invalid={Boolean(errors[name])} placeholder={`Enter ${label.toLowerCase()}`} />
                )}
                {errors[name] && <small className="field-error">{errors[name].message}</small>}
              </label>
            ))}
          </div>
          <div className="dialog-footer">
            <span className="demo-form-note"><i /> Saved only in this browser demo</span>
            <div><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}{record ? "Save changes" : "Create record"}</button></div>
          </div>
        </form>
      </section>
    </div>
  );
}

function exportCsv(columns, records, title) {
  const escapeValue = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const content = [
    columns.map(([, label]) => escapeValue(label)).join(","),
    ...records.map((record) => columns.map(([key]) => escapeValue(record[key])).join(",")),
  ].join("\r\n");
  const file = new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ModulePage({ roleId, moduleId }) {
  const definition = moduleDefinitions[moduleId];
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("Present");
  const [dialogRecord, setDialogRecord] = useState(undefined);
  const queryKey = ["records", moduleId];
  const { data: records = [], isLoading, isError, error } = useQuery({
    queryKey,
    queryFn: () => listRecords(moduleId),
  });
  const saveMutation = useMutation({
    mutationFn: (record) => saveRecord(moduleId, record),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
      setDialogRecord(undefined);
      toast.success("Changes saved in this demo");
    },
    onError: () => toast.error("Couldn’t save this record. Please try again."),
  });
  const deleteMutation = useMutation({
    mutationFn: (id) => deleteRecord(moduleId, id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
      toast.success("Record removed from demo data");
    },
    onError: () => toast.error("Couldn’t remove this record. Please try again."),
  });
  const bulkMutation = useMutation({
    mutationFn: ({ ids, status }) => updateRecords(moduleId, ids, { status }),
    onSuccess: (updated, variables) => {
      queryClient.setQueryData(queryKey, updated);
      setSelectedIds([]);
      toast.success(`${variables.ids.length} attendance records updated`);
    },
    onError: () => toast.error("Couldn’t update the selected attendance records."),
  });
  const canManage = !isReadOnlyForRole(roleId, moduleId);
  const canBulkMark = moduleId === "attendance" && roleId === "teacher";
  const createLabel = roleId === "student" && moduleId === "submissions"
    ? "Submit work"
    : roleId === "student" && moduleId === "leave"
      ? "Request leave"
      : `Add ${definition.title.replace(/s$/, "")}`;
  const statusColumn = definition.columns.find(([key]) => key === "status");
  const availableStatuses = useMemo(() => [...new Set(records.map((record) => record.status).filter(Boolean))], [records]);
  const filteredRecords = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesSearch = !normalized || definition.columns.some(([key]) => String(record[key] ?? "").toLowerCase().includes(normalized));
      const matchesStatus = statusFilter === "All statuses" || !statusColumn || record.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [definition.columns, records, search, statusColumn, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const pageRecords = filteredRecords.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [search, statusFilter, moduleId]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  if (isLoading) {
    return <div className="module-loading"><LoaderCircle className="spin" size={24} /><span>Loading demo records…</span></div>;
  }
  if (isError) {
    return <div className="module-error"><CircleAlert size={22} /><div><strong>Couldn’t load this module</strong><span>{error?.message || "The demo data is unavailable."}</span></div></div>;
  }

  const handleSave = (values) => saveMutation.mutateAsync({ ...(dialogRecord || {}), ...values });
  const confirmDelete = (record) => {
    if (window.confirm(`Remove "${record[definition.columns[1]?.[0]] || record.id}" from this local demo?`)) {
      deleteMutation.mutate(record.id);
    }
  };
  const markPresent = (record) => {
    saveMutation.mutate({ ...record, status: "Present" });
  };
  const currentPageIds = pageRecords.map((record) => record.id);
  const allCurrentPageSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.includes(id));
  const toggleCurrentPage = (checked) => setSelectedIds((previous) => checked
    ? [...new Set([...previous, ...currentPageIds])]
    : previous.filter((id) => !currentPageIds.includes(id)));

  return (
    <div className="module-page">
      <div className="page-heading module-heading">
        <div>
          <div className="eyebrow-label"><span className="eyebrow-line" /> CAMPUS WORKSPACE <span className="heading-slash">/</span> {definition.title.toUpperCase()}</div>
          <h1>{definition.title}</h1>
          <p>{definition.description}</p>
        </div>
        <div className="module-heading-actions">
          <span className="record-count"><UsersRound size={15} />{records.length} {records.length === 1 ? "record" : "records"}</span>
          <button className="button button-secondary button-compact" onClick={() => exportCsv(definition.columns, filteredRecords, definition.title)}><ArrowDownToLine size={16} />Export</button>
          {canManage && <button className="button button-primary button-compact" onClick={() => setDialogRecord(null)}><Plus size={16} />{createLabel}</button>}
        </div>
      </div>

      <section className="surface-card data-card">
        <div className="data-toolbar">
          <div className="data-toolbar-title"><span className="table-icon"><ClipboardList size={17} /></span><div><strong>{definition.title}</strong><span>Manage and review records in your workspace</span></div></div>
          <div className="table-tools">
            {canBulkMark && selectedIds.length > 0 && (
              <div className="bulk-toolbar">
                <span>{selectedIds.length} selected</span>
                <label className="select-shell">
                  <select value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)} aria-label="Bulk attendance status">
                    {["Present", "Absent", "Late", "Leave", "Excused"].map((status) => <option key={status}>{status}</option>)}
                  </select><ChevronDown size={13} />
                </label>
                <button className="bulk-apply" disabled={bulkMutation.isPending} onClick={() => bulkMutation.mutate({ ids: selectedIds, status: bulkStatus })}>
                  {bulkMutation.isPending ? <LoaderCircle size={13} className="spin" /> : <Check size={13} />}Apply
                </button>
              </div>
            )}
            <label className="table-search"><Search size={15} /><input placeholder="Search records..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search records" /></label>
            {statusColumn && <label className="filter-select"><SlidersHorizontal size={14} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option>All statuses</option>{availableStatuses.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={13} /></label>}
            <button className="icon-button table-more" aria-label="Reset demo data" title="Reset demo data to starter records" onClick={() => {
              if (window.confirm("Reset this module to its original sample records?")) {
                resetDemoData(moduleId).then((restored) => {
                  queryClient.setQueryData(queryKey, restored);
                  toast.success("Sample records restored");
                }).catch(() => toast.error("Couldn’t restore sample records"));
              }
            }}><MoreHorizontal size={19} /></button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr>
              {canBulkMark && <th className="selection-column"><input type="checkbox" aria-label="Select all attendance records on this page" checked={allCurrentPageSelected} onChange={(event) => toggleCurrentPage(event.target.checked)} /></th>}
              {definition.columns.map(([key, label]) => <th key={key}>{label}</th>)}
              <th className="actions-heading">Actions</th>
            </tr></thead>
            <tbody>
              {pageRecords.map((record) => (
                <tr key={record.id}>
                  {canBulkMark && <td className="selection-column"><input type="checkbox" aria-label={`Select attendance for ${record.student}`} checked={selectedIds.includes(record.id)} onChange={(event) => setSelectedIds((previous) => event.target.checked ? [...previous, record.id] : previous.filter((id) => id !== record.id))} /></td>}
                  {definition.columns.map(([key]) => (
                    <td key={key}>
                      {key === "status" ? <StatusBadge value={formatCell(record[key])} /> : key === "name" || key === "student"
                        ? <span className="primary-cell">{formatCell(record[key])}</span>
                        : key === "id" ? <span className="id-cell">{formatCell(record[key])}</span> : formatCell(record[key])}
                    </td>
                  ))}
                  <td className="row-actions">
                    {canManage && moduleId === "attendance" && roleId === "teacher" && record.status !== "Present" && <button className="row-icon-action present-action" aria-label={`Mark ${record.student} present`} title="Mark present" onClick={() => markPresent(record)}><Check size={16} /></button>}
                    {canManage && <button className="row-icon-action" aria-label={`Edit ${record.id}`} title="Edit record" onClick={() => setDialogRecord(record)}><Pencil size={15} /></button>}
                    {canManage && <button className="row-icon-action delete-action" aria-label={`Delete ${record.id}`} title="Delete record" onClick={() => confirmDelete(record)}><Trash2 size={15} /></button>}
                    {!canManage && <span className="read-only-label">View only</span>}
                  </td>
                </tr>
              ))}
              {pageRecords.length === 0 && <tr><td className="empty-table-cell" colSpan={definition.columns.length + 1 + Number(canBulkMark)}><span className="empty-icon"><Search size={20} /></span><strong>No matching records</strong><span>Try changing your search or filters.</span><button className="text-button" onClick={() => { setSearch(""); setStatusFilter("All statuses"); }}>Clear filters <X size={13} /></button></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Showing <strong>{filteredRecords.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredRecords.length)}</strong> of <strong>{filteredRecords.length}</strong> records</span>
          <div className="pagination">
            <button className="pagination-button" disabled={page <= 1} aria-label="Previous page" onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16} /></button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).slice(Math.max(0, Math.min(page - 2, pageCount - 3)), Math.max(3, Math.min(page - 2, pageCount - 3)) + 3).map((number) => (
              <button key={number} className={`pagination-button ${page === number ? "is-current" : ""}`} onClick={() => setPage(number)}>{number}</button>
            ))}
            <button className="pagination-button" disabled={page >= pageCount} aria-label="Next page" onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
      <div className="demo-data-note"><span className="demo-dot" /><span>Sample data only — edits are stored in this browser and are not sent to a backend.</span></div>
      {dialogRecord !== undefined && <RecordDialog definition={definition} record={dialogRecord} onClose={() => setDialogRecord(undefined)} onSave={handleSave} saving={saveMutation.isPending} />}
    </div>
  );
}
