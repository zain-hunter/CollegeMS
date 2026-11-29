import { moduleDefinitions } from "../data/portalConfig.js";

const storageKey = (moduleId) => `collegems.demo.${moduleId}`;
const wait = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 120));

export async function listRecords(moduleId) {
  const definition = moduleDefinitions[moduleId];
  if (!definition) throw new Error(`Unknown demo module: ${moduleId}`);
  const saved = localStorage.getItem(storageKey(moduleId));
  const records = saved === null ? definition.records : JSON.parse(saved);
  return wait(records);
}

export async function saveRecord(moduleId, record) {
  const records = await listRecords(moduleId);
  const existingIndex = records.findIndex((entry) => entry.id === record.id);
  let updated;
  if (existingIndex >= 0) {
    updated = records.map((entry, index) => (index === existingIndex ? { ...entry, ...record } : entry));
  } else {
    const prefix = moduleId.slice(0, 2).toUpperCase();
    const created = { ...record, id: `${prefix}-${Date.now().toString().slice(-6)}` };
    updated = [created, ...records];
  }
  localStorage.setItem(storageKey(moduleId), JSON.stringify(updated));
  return wait(updated);
}

export async function updateRecords(moduleId, recordIds, changes) {
  const selectedIds = new Set(recordIds);
  const records = await listRecords(moduleId);
  const updated = records.map((record) => selectedIds.has(record.id) ? { ...record, ...changes } : record);
  localStorage.setItem(storageKey(moduleId), JSON.stringify(updated));
  return wait(updated);
}

export async function deleteRecord(moduleId, recordId) {
  const records = await listRecords(moduleId);
  const updated = records.filter((entry) => entry.id !== recordId);
  localStorage.setItem(storageKey(moduleId), JSON.stringify(updated));
  return wait(updated);
}

export async function resetDemoData(moduleId) {
  const definition = moduleDefinitions[moduleId];
  if (!definition) throw new Error(`Unknown demo module: ${moduleId}`);
  localStorage.removeItem(storageKey(moduleId));
  return wait(definition.records);
}
