import { afterEach, describe, expect, it } from "vitest";
import { deleteRecord, listRecords, resetDemoData, saveRecord, updateRecords } from "./mockApi.js";

afterEach(() => {
  localStorage.clear();
});

describe("demo records", () => {
  it("creates, updates, and deletes records in browser storage", async () => {
    const original = await listRecords("students");
    const created = await saveRecord("students", { name: "Test Student", program: "Testing" });
    expect(created).toHaveLength(original.length + 1);
    expect(created[0].name).toBe("Test Student");

    const updated = await saveRecord("students", { ...created[0], program: "Updated program" });
    expect(updated[0].program).toBe("Updated program");

    const deleted = await deleteRecord("students", created[0].id);
    expect(deleted).toHaveLength(original.length);
  });

  it("restores the module seed when demo data is reset", async () => {
    await saveRecord("attendance", { student: "Test", course: "Test course" });
    const restored = await resetDemoData("attendance");
    expect(restored).toEqual(await listRecords("attendance"));
  });

  it("applies an attendance status to several selected records", async () => {
    const records = await listRecords("attendance");
    const updated = await updateRecords("attendance", records.slice(0, 2).map((record) => record.id), { status: "Excused" });
    expect(updated.slice(0, 2).map((record) => record.status)).toEqual(["Excused", "Excused"]);
    expect(updated[2].status).toBe(records[2].status);
  });
});
