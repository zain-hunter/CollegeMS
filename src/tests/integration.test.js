import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import path from "node:path";
import request from "supertest";
import { app } from "../app.js";
import { AuditLog } from "../modules/audit/audit.model.js";
import { flushAuditEvents } from "../modules/audit/audit.middleware.js";
import { ROLES } from "../config/constants.js";
import { DocumentRecord } from "../modules/documents/document.model.js";
import { privateUploadDirectory } from "../modules/documents/document.storage.js";
import { User } from "../modules/users/user.model.js";
import { createInitialAdmin } from "../modules/users/user.service.js";
import { signAccessToken } from "../utils/tokens.js";

const databaseName = `collegems_integration_${process.pid}_${randomUUID().replaceAll("-", "")}`;
const databaseUri = `mongodb://127.0.0.1:27017/${databaseName}`;
const testPassword = "IntegrationTest!Password123";
const accessTokens = {};
const academicFixture = {};
const financeFixture = {};
const hrFixture = {};

async function createTestUsers() {
  await createInitialAdmin({
    name: "admin integration user",
    email: "admin@integration.invalid",
    password: testPassword,
  });

  for (const role of ROLES.filter((item) => item !== "admin")) {
    const user = new User({
      name: `${role} integration user`,
      email: `${role}@integration.invalid`,
      role,
      permissions: [],
      status: "active",
    });
    await user.setPassword(testPassword);
    await user.save();
  }

  for (const user of await User.find({}).select('_id role permissions')) {
    accessTokens[user.role] = signAccessToken(user);
  }
}

async function loginAs(role) {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: `${role}@integration.invalid`, password: testPassword });
  expect(response.status).toBe(200);
  return response.body.data;
}

async function waitForAuditEvent(filter) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushAuditEvents();
    const event = await AuditLog.findOne(filter).sort({ createdAt: -1 }).lean();
    if (event) return event;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("Timed out waiting for an audit event");
}

function parseBinaryResponse(response, callback) {
  const chunks = [];
  response.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
  response.on("end", () => callback(null, Buffer.concat(chunks)));
}

const integrationDescribe = process.env.RUN_DB_INTEGRATION === "true" ? describe : describe.skip;

integrationDescribe("real backend API integration using an isolated MongoDB database", () => {
  beforeAll(async () => {
    await mongoose.connect(databaseUri, { serverSelectionTimeoutMS: 5000 });
    await createTestUsers();
  }, 60000);

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await flushAuditEvents();
      const documents = await DocumentRecord.find({}).select("+storageKey").lean();
      for (const document of documents) {
        await fs.unlink(path.join(privateUploadDirectory, document.storageKey)).catch((error) => {
          if (error.code !== "ENOENT") throw error;
        });
      }
      await fs.rmdir(privateUploadDirectory).catch((error) => {
        if (error.code !== "ENOENT" && error.code !== "ENOTEMPTY") throw error;
      });
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  });

  test.each(["student", "teacher", "hod", "principal", "accountant", "exam_officer"])(
    "%s can log in and retrieve its verified identity",
    async (role) => {
      const session = await loginAs(role);
      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${session.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.user.role).toBe(role);
      expect(response.body.data.user).not.toHaveProperty("passwordHash");
    },
  );

  test("initial admin setup creates an active admin and refuses a second bootstrap", async () => {
    const administrator = await User.findOne({ role: "admin" }).select("+passwordHash");
    expect(administrator.permissions).toEqual(["users:create", "users:update"]);
    expect(await administrator.comparePassword(testPassword)).toBe(true);
    await expect(createInitialAdmin({
      name: "Another admin",
      email: "another-admin@integration.invalid",
      password: testPassword,
    })).rejects.toMatchObject({ statusCode: 409 });
  });

  test("student dashboard health request reads actual API and MongoDB state", async () => {
    await loginAs("student");
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("healthy");
    expect(response.body.data.database).toBe("connected");
  });

  test("admin user list follows API pagination and role authorization", async () => {
    const adminSession = await loginAs("admin");
    const response = await request(app)
      .get("/api/v1/users?page=1&limit=2")
      .set("Authorization", `Bearer ${adminSession.accessToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(2);
    expect(response.body.data.pagination).toMatchObject({ page: 1, limit: 2, total: ROLES.length });

    const studentSession = await loginAs("student");
    const forbidden = await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${studentSession.accessToken}`);
    expect(forbidden.status).toBe(403);

    const agent = request.agent(app);
    const csrfResponse = await agent.get("/api/v1/auth/csrf");
    const createdResponse = await agent
      .post("/api/v1/users")
      .set("Authorization", `Bearer ${adminSession.accessToken}`)
      .set("X-CSRF-Token", csrfResponse.body.data.csrfToken)
      .send({
        name: "New student",
        email: "new-student@integration.invalid",
        password: "A-Strong-Student-Password1",
        role: "student",
      });

    expect(createdResponse.status).toBe(201);
    expect(createdResponse.body.data.user).toMatchObject({
      name: "New student",
      email: "new-student@integration.invalid",
      role: "student",
      status: "active",
    });
    expect(createdResponse.body.data.user).not.toHaveProperty("passwordHash");
  });

  test("refresh rotates the cookie and logout revokes the refresh session", async () => {
    const agent = request.agent(app);
    const loginResponse = await agent
      .post("/api/v1/auth/login")
      .send({ email: "student@integration.invalid", password: testPassword });
    expect(loginResponse.status).toBe(200);

    const csrfResponse = await agent.get("/api/v1/auth/csrf");
    const refreshResponse = await agent
      .post("/api/v1/auth/refresh")
      .set("X-CSRF-Token", csrfResponse.body.data.csrfToken)
      .send({});
    expect(refreshResponse.status).toBe(200);
    expect(refreshResponse.body.data.accessToken).toBeTruthy();

    const nextCsrf = await agent.get("/api/v1/auth/csrf");
    const logoutResponse = await agent
      .post("/api/v1/auth/logout")
      .set("X-CSRF-Token", nextCsrf.body.data.csrfToken)
      .send({});
    expect(logoutResponse.status).toBe(200);

    const finalCsrf = await agent.get("/api/v1/auth/csrf");
    const revokedRefresh = await agent
      .post("/api/v1/auth/refresh")
      .set("X-CSRF-Token", finalCsrf.body.data.csrfToken)
      .send({});
    expect(revokedRefresh.status).toBe(401);
  });

  test("admin configures department, course, class, roster, and teacher assignment", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const adminHeader = `Bearer ${accessTokens.admin}`;

    const departmentResponse = await agent
      .post("/api/v1/departments")
      .set("Authorization", adminHeader)
      .set("X-CSRF-Token", csrfToken)
      .send({ name: "Integration Computing", code: "IC", description: "Test department" });
    expect(departmentResponse.status).toBe(201);
    academicFixture.departmentId = departmentResponse.body.data.department._id;

    await User.updateOne(
      { email: "hod@integration.invalid" },
      { $set: { department: academicFixture.departmentId } },
    );

    const courseResponse = await agent
      .post("/api/v1/courses")
      .set("Authorization", adminHeader)
      .set("X-CSRF-Token", csrfToken)
      .send({
        departmentId: academicFixture.departmentId,
        code: "IC101",
        name: "Integration Computing 101",
        credits: 3,
      });
    expect(courseResponse.status).toBe(201);
    academicFixture.courseId = courseResponse.body.data.course._id;

    const classResponse = await agent
      .post("/api/v1/classes")
      .set("Authorization", adminHeader)
      .set("X-CSRF-Token", csrfToken)
      .send({
        courseId: academicFixture.courseId,
        name: "Section A",
        academicYear: "2026-2027",
        term: 1,
        capacity: 30,
      });
    expect(classResponse.status).toBe(201);
    academicFixture.classSectionId = classResponse.body.data.classSection._id;

    const newStudent = await User.findOne({ email: "new-student@integration.invalid" });
    accessTokens.new_student = signAccessToken(newStudent);
    academicFixture.studentIds = [
      (await User.findOne({ email: "student@integration.invalid" }))._id.toString(),
      newStudent._id.toString(),
    ];
    for (const studentId of academicFixture.studentIds) {
      const enrollmentResponse = await agent
        .post("/api/v1/enrollments")
        .set("Authorization", adminHeader)
        .set("X-CSRF-Token", csrfToken)
        .send({ studentId, classSectionId: academicFixture.classSectionId });
      expect(enrollmentResponse.status).toBe(201);
    }

    const teacher = await User.findOne({ email: "teacher@integration.invalid" });
    const assignmentResponse = await agent
      .post("/api/v1/teaching-assignments")
      .set("Authorization", adminHeader)
      .set("X-CSRF-Token", csrfToken)
      .send({ teacherId: teacher._id.toString(), classSectionId: academicFixture.classSectionId });
    expect(assignmentResponse.status).toBe(201);

    const hodDepartments = await request(app)
      .get("/api/v1/departments")
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodDepartments.status).toBe(200);
    expect(hodDepartments.body.data.items.map((item) => item._id))
      .toEqual([academicFixture.departmentId]);

    const studentCourses = await request(app)
      .get("/api/v1/courses")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentCourses.status).toBe(200);
    expect(studentCourses.body.data.items.map((item) => item._id)).toContain(academicFixture.courseId);
  });

  test("admissions and HR workflows enforce staff ownership and audited decisions", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const admissionOfficer = `Bearer ${accessTokens.admission_officer}`;
    const hrOfficer = `Bearer ${accessTokens.hr_officer}`;

    const applicationResponse = await agent
      .post("/api/v1/admissions/applications")
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        applicantName: "Integration Applicant",
        email: "applicant@integration.invalid",
        phone: "+1-555-0100",
        courseId: academicFixture.courseId,
        academicYear: "2026-2027",
      });
    expect(applicationResponse.status).toBe(201);
    const applicationId = applicationResponse.body.data.application._id;
    expect(applicationResponse.body.data.application.status).toBe("submitted");

    const studentCannotListApplications = await request(app)
      .get("/api/v1/admissions/applications")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentCannotListApplications.status).toBe(403);

    const invalidTransition = await agent
      .patch(`/api/v1/admissions/applications/${applicationId}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "accepted" });
    expect(invalidTransition.status).toBe(409);

    const underReview = await agent
      .patch(`/api/v1/admissions/applications/${applicationId}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "under_review" });
    expect(underReview.status).toBe(200);
    const accepted = await agent
      .patch(`/api/v1/admissions/applications/${applicationId}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "accepted", note: "Entry requirements verified" });
    expect(accepted.status).toBe(200);
    expect(accepted.body.data.application.reviewHistory).toHaveLength(2);
    expect(accepted.body.data.application.status).toBe("accepted");

    const duplicateApplication = await agent
      .post("/api/v1/admissions/applications")
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        applicantName: "Duplicate Applicant",
        email: "applicant@integration.invalid",
        courseId: academicFixture.courseId,
        academicYear: "2026-2027",
      });
    expect(duplicateApplication.status).toBe(409);

    const secondApplication = await agent
      .post("/api/v1/admissions/applications")
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        applicantName: "Second Applicant",
        email: "second-applicant@integration.invalid",
        courseId: academicFixture.courseId,
        academicYear: "2026-2027",
      });
    expect(secondApplication.status).toBe(201);
    const applicationRejectionWithoutReason = await agent
      .patch(`/api/v1/admissions/applications/${secondApplication.body.data.application._id}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "rejected" });
    expect(applicationRejectionWithoutReason.status).toBe(422);
    expect((await agent
      .patch(`/api/v1/admissions/applications/${secondApplication.body.data.application._id}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "under_review" })).status).toBe(200);
    const rejectedApplication = await agent
      .patch(`/api/v1/admissions/applications/${secondApplication.body.data.application._id}/review`)
      .set("Authorization", admissionOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "rejected", note: "Entry requirements not met" });
    expect(rejectedApplication.status).toBe(200);
    expect(rejectedApplication.body.data.application.status).toBe("rejected");

    const admissionEmployee = await User.findOne({ email: "admission_officer@integration.invalid" });
    const admissionEmployeeProfile = await agent
      .post("/api/v1/employees")
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        userId: admissionEmployee._id.toString(),
        employeeNumber: "EMP-ADMISSIONS-001",
        jobTitle: "Admissions Officer",
        startDate: "2026-01-01",
      });
    expect(admissionEmployeeProfile.status).toBe(201);
    const terminatedProfile = await agent
      .patch(`/api/v1/employees/${admissionEmployeeProfile.body.data.employee._id}`)
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "terminated" });
    expect(terminatedProfile.status).toBe(200);
    expect((await User.findById(admissionEmployee._id).select("status")).status).toBe("inactive");
    const terminatedEmployeeCannotUseSession = await request(app)
      .get("/api/v1/employees/me")
      .set("Authorization", admissionOfficer);
    expect(terminatedEmployeeCannotUseSession.status).toBe(401);

    const teacher = await User.findOne({ email: "teacher@integration.invalid" });
    const employeeResponse = await agent
      .post("/api/v1/employees")
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        userId: teacher._id.toString(),
        employeeNumber: "EMP-TEACHER-001",
        departmentId: academicFixture.departmentId,
        jobTitle: "Instructor",
        startDate: "2026-01-01",
      });
    expect(employeeResponse.status).toBe(201);
    hrFixture.employeeId = employeeResponse.body.data.employee._id;

    const ownProfile = await request(app)
      .get("/api/v1/employees/me")
      .set("Authorization", `Bearer ${accessTokens.teacher}`);
    expect(ownProfile.status).toBe(200);
    expect(ownProfile.body.data.employee.employeeNumber).toBe("EMP-TEACHER-001");

    const studentProfileAttempt = await request(app)
      .get("/api/v1/employees/me")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentProfileAttempt.status).toBe(403);

    const leaveResponse = await agent
      .post("/api/v1/leave-requests")
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        leaveType: "annual",
        startDate: "2027-01-10",
        endDate: "2027-01-12",
        reason: "Personal time off",
      });
    expect(leaveResponse.status).toBe(201);
    const leaveId = leaveResponse.body.data.leaveRequest._id;

    const ownLeaveRequests = await request(app)
      .get("/api/v1/leave-requests")
      .set("Authorization", `Bearer ${accessTokens.teacher}`);
    expect(ownLeaveRequests.status).toBe(200);
    expect(ownLeaveRequests.body.data.items).toHaveLength(1);

    const ownLeaveRequest = await request(app)
      .get(`/api/v1/leave-requests/${leaveId}`)
      .set("Authorization", `Bearer ${accessTokens.teacher}`);
    expect(ownLeaveRequest.status).toBe(200);

    const overlappingLeave = await agent
      .post("/api/v1/leave-requests")
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        leaveType: "personal",
        startDate: "2027-01-12",
        endDate: "2027-01-14",
        reason: "Overlapping dates",
      });
    expect(overlappingLeave.status).toBe(409);

    const anotherEmployeeRead = await request(app)
      .get(`/api/v1/leave-requests/${leaveId}`)
      .set("Authorization", `Bearer ${accessTokens.accountant}`);
    expect(anotherEmployeeRead.status).toBe(404);

    const approved = await agent
      .patch(`/api/v1/leave-requests/${leaveId}/review`)
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "approved", reason: "Coverage has been arranged" });
    expect(approved.status).toBe(200);
    expect(approved.body.data.leaveRequest.reviewHistory).toHaveLength(1);
    expect(approved.body.data.leaveRequest.status).toBe("approved");

    const secondLeave = await agent
      .post("/api/v1/leave-requests")
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        leaveType: "unpaid",
        startDate: "2027-02-01",
        endDate: "2027-02-02",
        reason: "Personal commitment",
      });
    expect(secondLeave.status).toBe(201);
    const rejectionWithoutReason = await agent
      .patch(`/api/v1/leave-requests/${secondLeave.body.data.leaveRequest._id}/review`)
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "rejected" });
    expect(rejectionWithoutReason.status).toBe(422);
    const rejected = await agent
      .patch(`/api/v1/leave-requests/${secondLeave.body.data.leaveRequest._id}/review`)
      .set("Authorization", hrOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "rejected", reason: "Insufficient coverage" });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.leaveRequest.status).toBe("rejected");
  });

  test("accountant issues invoices and verifies or rejects student payment claims safely", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const accountant = `Bearer ${accessTokens.accountant}`;
    const student = `Bearer ${accessTokens.student}`;

    const feeResponse = await agent
      .post("/api/v1/fee-structures")
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrfToken)
      .send({
        name: "Integration tuition",
        code: "TUITION",
        departmentId: academicFixture.departmentId,
        academicYear: "2026-2027",
        term: 1,
        amountMinor: 10000,
        currency: "USD",
      });
    expect(feeResponse.status).toBe(201);
    financeFixture.feeStructureId = feeResponse.body.data.feeStructure._id;

    const invoiceResponse = await agent
      .post("/api/v1/invoices")
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrfToken)
      .send({
        feeStructureId: financeFixture.feeStructureId,
        studentId: academicFixture.studentIds[0],
        classSectionId: academicFixture.classSectionId,
        dueDate: "2027-01-15",
      });
    expect(invoiceResponse.status).toBe(201);
    financeFixture.invoiceId = invoiceResponse.body.data.invoice._id;
    expect(invoiceResponse.body.data.invoice).toMatchObject({
      amountMinor: 10000,
      paidAmountMinor: 0,
      pendingAmountMinor: 0,
      balanceMinor: 10000,
      currency: "USD",
      status: "unpaid",
    });

    const studentInvoices = await request(app)
      .get("/api/v1/invoices")
      .set("Authorization", student);
    expect(studentInvoices.status).toBe(200);
    expect(studentInvoices.body.data.items.map((invoice) => invoice._id))
      .toEqual([financeFixture.invoiceId]);

    const anotherStudentRead = await request(app)
      .get(`/api/v1/invoices/${financeFixture.invoiceId}`)
      .set("Authorization", `Bearer ${accessTokens.new_student}`);
    expect(anotherStudentRead.status).toBe(404);

    const paymentAttempts = await Promise.all([1, 2].map(() => agent
      .post(`/api/v1/invoices/${financeFixture.invoiceId}/payments`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ amountMinor: 6000, method: "bank_transfer", reference: "BANK-REF-001" })));
    expect(paymentAttempts.map((response) => response.status).sort()).toEqual([201, 409]);
    const paymentResponse = paymentAttempts.find((response) => response.status === 201);
    expect(paymentResponse.status).toBe(201);
    const paymentId = paymentResponse.body.data.invoice.payments[0]._id;
    expect(paymentResponse.body.data.invoice).toMatchObject({
      pendingAmountMinor: 6000,
      balanceMinor: 10000,
      status: "unpaid",
    });

    const paymentList = await request(app)
      .get("/api/v1/payments?status=pending")
      .set("Authorization", accountant);
    expect(paymentList.status).toBe(200);
    expect(paymentList.body.data.items).toHaveLength(1);
    expect(paymentList.body.data.items[0]).toMatchObject({
      invoiceId: financeFixture.invoiceId,
      amountMinor: 6000,
      status: "pending",
    });

    const studentCannotVerify = await agent
      .patch(`/api/v1/payments/${financeFixture.invoiceId}/${paymentId}/verify`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(studentCannotVerify.status).toBe(403);

    const verificationAttempts = await Promise.all([1, 2].map(() => agent
      .patch(`/api/v1/payments/${financeFixture.invoiceId}/${paymentId}/verify`)
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrfToken)));
    expect(verificationAttempts.map((response) => response.status).sort()).toEqual([200, 409]);
    const verified = verificationAttempts.find((response) => response.status === 200);
    expect(verified.status).toBe(200);
    expect(verified.body.data.invoice).toMatchObject({
      paidAmountMinor: 6000,
      pendingAmountMinor: 0,
      balanceMinor: 4000,
      status: "partially_paid",
    });

    const overpayment = await agent
      .post(`/api/v1/invoices/${financeFixture.invoiceId}/payments`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ amountMinor: 4001, method: "cash" });
    expect(overpayment.status).toBe(409);

    const rejectedClaim = await agent
      .post(`/api/v1/invoices/${financeFixture.invoiceId}/payments`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ amountMinor: 4000, method: "cash" });
    expect(rejectedClaim.status).toBe(201);
    const rejectedPaymentId = rejectedClaim.body.data.invoice.payments[1]._id;
    const rejected = await agent
      .patch(`/api/v1/payments/${financeFixture.invoiceId}/${rejectedPaymentId}/reject`)
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrfToken)
      .send({ reason: "Cash receipt does not match" });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.invoice).toMatchObject({
      paidAmountMinor: 6000,
      pendingAmountMinor: 0,
      balanceMinor: 4000,
      status: "partially_paid",
    });
    expect(rejected.body.data.invoice.payments[1]).toMatchObject({
      status: "rejected",
      rejectionReason: "Cash receipt does not match",
    });

    const finalClaim = await agent
      .post(`/api/v1/invoices/${financeFixture.invoiceId}/payments`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ amountMinor: 4000, method: "mobile_money", reference: "MM-REF-002" });
    expect(finalClaim.status).toBe(201);
    const finalPaymentId = finalClaim.body.data.invoice.payments[2]._id;
    const finalVerification = await agent
      .patch(`/api/v1/payments/${financeFixture.invoiceId}/${finalPaymentId}/verify`)
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrfToken);
    expect(finalVerification.status).toBe(200);
    expect(finalVerification.body.data.invoice).toMatchObject({
      paidAmountMinor: 10000,
      pendingAmountMinor: 0,
      balanceMinor: 0,
      status: "paid",
    });

    const studentPaymentList = await request(app)
      .get("/api/v1/payments")
      .set("Authorization", student);
    expect(studentPaymentList.status).toBe(200);
    expect(studentPaymentList.body.data.items).toHaveLength(3);

    const hodInvoices = await request(app)
      .get("/api/v1/invoices")
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodInvoices.status).toBe(200);
    expect(hodInvoices.body.data.items).toHaveLength(1);
  });

  test("teacher marks attendance and audited corrections are visible only to authorized users", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const records = academicFixture.studentIds.map((studentId, index) => ({
      studentId,
      status: index === 0 ? "present" : "late",
    }));
    const incompleteRoster = await agent
      .post("/api/v1/attendance/sessions")
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        classSectionId: academicFixture.classSectionId,
        date: new Date().toISOString().slice(0, 10),
        records: records.slice(0, 1),
      });
    expect(incompleteRoster.status).toBe(422);

    const marked = await agent
      .post("/api/v1/attendance/sessions")
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        classSectionId: academicFixture.classSectionId,
        date: new Date().toISOString().slice(0, 10),
        records,
      });
    expect(marked.status).toBe(201);
    const sessionId = marked.body.data.session._id;

    const missingReason = await agent
      .patch(`/api/v1/attendance/sessions/${sessionId}/records/${academicFixture.studentIds[0]}`)
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "absent" });
    expect(missingReason.status).toBe(422);

    const corrected = await agent
      .patch(`/api/v1/attendance/sessions/${sessionId}/records/${academicFixture.studentIds[0]}`)
      .set("Authorization", `Bearer ${accessTokens.teacher}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "absent", reason: "Verified paper register" });
    expect(corrected.status).toBe(200);
    expect(corrected.body.data.session.records[0].corrections).toHaveLength(1);

    const studentView = await request(app)
      .get("/api/v1/attendance/mine")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentView.status).toBe(200);
    expect(studentView.body.data.items[0].records).toHaveLength(1);

    const studentSessionRead = await request(app)
      .get(`/api/v1/attendance/sessions/${sessionId}`)
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentSessionRead.status).toBe(403);
  });

  test("exam officer publishes only complete results and students see only their own", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const examOfficer = `Bearer ${accessTokens.exam_officer}`;
    const teacher = `Bearer ${accessTokens.teacher}`;
    const examResponse = await agent
      .post("/api/v1/exams")
      .set("Authorization", examOfficer)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Integration Midterm",
        classSectionId: academicFixture.classSectionId,
        examDate: new Date().toISOString().slice(0, 10),
        maxMarks: 100,
        passMarks: 50,
      });
    expect(examResponse.status).toBe(201);
    const examId = examResponse.body.data.exam._id;

    const opened = await agent
      .patch(`/api/v1/exams/${examId}/open`)
      .set("Authorization", examOfficer)
      .set("X-CSRF-Token", csrfToken);
    expect(opened.status).toBe(200);
    expect(opened.body.data.exam.roster).toHaveLength(2);

    const markFirstStudent = (studentId, marks, reason) => agent
      .put(`/api/v1/exams/${examId}/marks/${studentId}`)
      .set("Authorization", teacher)
      .set("X-CSRF-Token", csrfToken)
      .send({ marks, ...(reason ? { reason } : {}) });

    expect((await markFirstStudent(academicFixture.studentIds[0], 80)).status).toBe(200);
    const incompletePublish = await agent
      .patch(`/api/v1/exams/${examId}/publish`)
      .set("Authorization", examOfficer)
      .set("X-CSRF-Token", csrfToken);
    expect(incompletePublish.status).toBe(409);

    expect((await markFirstStudent(academicFixture.studentIds[1], 40)).status).toBe(200);
    const correction = await markFirstStudent(academicFixture.studentIds[0], 82, "Rechecked answer sheet");
    expect(correction.status).toBe(200);
    expect(correction.body.data.mark.corrections).toHaveLength(1);

    const published = await agent
      .patch(`/api/v1/exams/${examId}/publish`)
      .set("Authorization", examOfficer)
      .set("X-CSRF-Token", csrfToken);
    expect(published.status).toBe(200);

    const studentResults = await request(app)
      .get("/api/v1/results/mine")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentResults.status).toBe(200);
    expect(studentResults.body.data.items).toHaveLength(1);
    expect(studentResults.body.data.items[0]).toMatchObject({ marks: 82, percentage: 82, passed: true });

    const studentCannotReadCohortMarks = await request(app)
      .get(`/api/v1/exams/${examId}/marks`)
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentCannotReadCohortMarks.status).toBe(403);

    expect((await markFirstStudent(academicFixture.studentIds[0], 85, "Late correction")).status).toBe(409);
  });

  test("management analytics aggregate real records and enforce department scope", async () => {
    const academicYear = "2026-2027";
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const accountant = `Bearer ${accessTokens.accountant}`;
    const secondFee = await agent
      .post("/api/v1/fee-structures")
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrf.body.data.csrfToken)
      .send({
        name: "Integration books",
        code: "BOOKS",
        departmentId: academicFixture.departmentId,
        academicYear,
        term: 1,
        amountMinor: 2750,
        currency: "EUR",
      });
    expect(secondFee.status).toBe(201);
    const secondInvoice = await agent
      .post("/api/v1/invoices")
      .set("Authorization", accountant)
      .set("X-CSRF-Token", csrf.body.data.csrfToken)
      .send({
        feeStructureId: secondFee.body.data.feeStructure._id,
        studentId: academicFixture.studentIds[1],
        classSectionId: academicFixture.classSectionId,
        dueDate: "2027-01-15",
      });
    expect(secondInvoice.status).toBe(201);

    const principalOverview = await request(app)
      .get(`/api/v1/management/overview?academicYear=${academicYear}`)
      .set("Authorization", `Bearer ${accessTokens.principal}`);
    expect(principalOverview.status).toBe(200);
    expect(principalOverview.body.data.overview.summary).toMatchObject({
      activeDepartments: 1,
      activeCourses: 1,
      activeClassSections: 1,
      activeEnrollments: 2,
      activeEnrolledStudents: 2,
      attendance: {
        sessions: 1,
        present: 0,
        absent: 1,
        late: 1,
        excused: 0,
        attendanceRate: 50,
      },
      examinations: {
        publishedExams: 1,
        marksRecorded: 2,
        averagePercentage: 61,
      },
      admissions: { submitted: 0, under_review: 0, accepted: 1, rejected: 1 },
      pendingLeaveRequests: 0,
    });
    expect(principalOverview.body.data.overview.summary.financeByCurrency).toEqual(expect.arrayContaining([
      expect.objectContaining({
        currency: "USD",
        invoiceCount: 1,
        billedMinor: 10000,
        paidMinor: 10000,
        pendingMinor: 0,
        outstandingMinor: 0,
      }),
      expect.objectContaining({
        currency: "EUR",
        invoiceCount: 1,
        billedMinor: 2750,
        paidMinor: 0,
        pendingMinor: 0,
        outstandingMinor: 2750,
      }),
    ]));
    expect(JSON.stringify(principalOverview.body.data.overview))
      .not.toContain(academicFixture.studentIds[0]);

    const hodPerformance = await request(app)
      .get(`/api/v1/management/department-performance?academicYear=${academicYear}&departmentId=${new mongoose.Types.ObjectId()}`)
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodPerformance.status).toBe(200);
    expect(hodPerformance.body.data.performance.department._id)
      .toBe(academicFixture.departmentId);
    expect(hodPerformance.body.data.performance.metrics.activeStudentAccounts).toBe(2);

    const missingDepartment = await request(app)
      .get("/api/v1/management/department-performance")
      .set("Authorization", `Bearer ${accessTokens.principal}`);
    expect(missingDepartment.status).toBe(422);

    const hodCannotReadInstitutionOverview = await request(app)
      .get("/api/v1/management/overview")
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodCannotReadInstitutionOverview.status).toBe(403);

    const studentCannotReadAnalytics = await request(app)
      .get("/api/v1/management/overview")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentCannotReadAnalytics.status).toBe(403);
  });

  test("campus service workflows preserve ownership, capacity, and audit history", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const admin = `Bearer ${accessTokens.admin}`;
    const student = `Bearer ${accessTokens.student}`;
    const secondStudent = `Bearer ${accessTokens.new_student}`;
    const teacher = `Bearer ${accessTokens.teacher}`;

    const libraryItemResponse = await agent
      .post("/api/v1/campus/library/items")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        code: "LIB-101",
        title: "Integration Library Book",
        author: "Test Author",
        category: "academic",
        copies: 1,
      });
    expect(libraryItemResponse.status).toBe(201);
    const libraryItemId = libraryItemResponse.body.data.libraryItem._id;
    expect(libraryItemResponse.body.data.libraryItem).not.toHaveProperty("loans");

    const firstLoanRequest = await agent
      .post(`/api/v1/campus/library/items/${libraryItemId}/loans`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(firstLoanRequest.status).toBe(201);
    const firstLoan = (await request(app)
      .get("/api/v1/campus/library/loans")
      .set("Authorization", admin)).body.data.items[0].loan;

    const secondLoanRequest = await agent
      .post(`/api/v1/campus/library/items/${libraryItemId}/loans`)
      .set("Authorization", secondStudent)
      .set("X-CSRF-Token", csrfToken);
    expect(secondLoanRequest.status).toBe(201);
    const ownLoans = await request(app)
      .get("/api/v1/campus/library/loans")
      .set("Authorization", secondStudent);
    expect(ownLoans.status).toBe(200);
    expect(ownLoans.body.data.items).toHaveLength(1);
    expect(ownLoans.body.data.items[0].loan.user).toBe(academicFixture.studentIds[1]);

    const unauthorizedLoanReview = await agent
      .patch(`/api/v1/campus/library/items/${libraryItemId}/loans/${firstLoan._id}/review`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "issued" });
    expect(unauthorizedLoanReview.status).toBe(403);
    const issuedLoan = await agent
      .patch(`/api/v1/campus/library/items/${libraryItemId}/loans/${firstLoan._id}/review`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "issued" });
    expect(issuedLoan.status).toBe(200);
    const noCopyAvailable = await agent
      .patch(`/api/v1/campus/library/items/${libraryItemId}/loans/${ownLoans.body.data.items[0].loan._id}/review`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "issued" });
    expect(noCopyAvailable.status).toBe(409);

    const returnRequest = await agent
      .post(`/api/v1/campus/library/items/${libraryItemId}/loans/${firstLoan._id}/return`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(returnRequest.status).toBe(200);
    const returnedLoan = await agent
      .patch(`/api/v1/campus/library/items/${libraryItemId}/loans/${firstLoan._id}/review`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "returned" });
    expect(returnedLoan.status).toBe(200);
    expect(returnedLoan.body.data.libraryItem.availableCopies).toBe(1);

    const routeResponse = await agent
      .post("/api/v1/campus/transport/routes")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        code: "BUS-01",
        name: "Integration Route",
        stops: [{ name: "North Gate", order: 2 }, { name: "Main Gate", order: 1 }],
        departureTime: "08:00",
        capacity: 1,
      });
    expect(routeResponse.status).toBe(201);
    const routeId = routeResponse.body.data.transportRoute._id;
    expect(routeResponse.body.data.transportRoute.stops.map((stop) => stop.order)).toEqual([1, 2]);

    const assignedRoute = await agent
      .post(`/api/v1/campus/transport/routes/${routeId}/assign`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(assignedRoute.status).toBe(201);
    expect(assignedRoute.body.data.transportRoute.availableSeats).toBe(0);
    const fullRoute = await agent
      .post(`/api/v1/campus/transport/routes/${routeId}/assign`)
      .set("Authorization", secondStudent)
      .set("X-CSRF-Token", csrfToken);
    expect(fullRoute.status).toBe(409);
    const selfCancellation = await agent
      .post(`/api/v1/campus/transport/routes/${routeId}/cancel`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(selfCancellation.status).toBe(200);
    const secondAssignment = await agent
      .post(`/api/v1/campus/transport/routes/${routeId}/assign`)
      .set("Authorization", secondStudent)
      .set("X-CSRF-Token", csrfToken);
    expect(secondAssignment.status).toBe(201);

    const inventoryResponse = await agent
      .post("/api/v1/campus/inventory/items")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({ sku: "INV-001", name: "Integration Laptop", unit: "piece", location: "IT store" });
    expect(inventoryResponse.status).toBe(201);
    const inventoryItemId = inventoryResponse.body.data.inventoryItem._id;
    const received = await agent
      .post(`/api/v1/campus/inventory/items/${inventoryItemId}/movements`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({ direction: "receive", quantity: 5, reason: "Initial stock received" });
    expect(received.status).toBe(201);
    const assignedToStudent = await agent
      .post(`/api/v1/campus/inventory/items/${inventoryItemId}/movements`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        direction: "issue",
        quantity: 1,
        reason: "Student equipment checkout",
        issuedToUserId: academicFixture.studentIds[0],
      });
    expect(assignedToStudent.status).toBe(201);
    const issueAttempts = await Promise.all([
      agent
        .post(`/api/v1/campus/inventory/items/${inventoryItemId}/movements`)
        .set("Authorization", admin)
        .set("X-CSRF-Token", csrfToken)
        .send({
          direction: "issue",
          quantity: 4,
          reason: "Assigned equipment to student",
          issuedToUserId: academicFixture.studentIds[0],
        }),
      agent
        .post(`/api/v1/campus/inventory/items/${inventoryItemId}/movements`)
        .set("Authorization", admin)
        .set("X-CSRF-Token", csrfToken)
        .send({
          direction: "issue",
          quantity: 4,
          reason: "Assigned equipment to teacher",
          issuedToUserId: (await User.findOne({ role: "teacher" }))._id.toString(),
        }),
    ]);
    expect(issueAttempts.map((response) => response.status).sort()).toEqual([201, 409]);
    const studentMovements = await request(app)
      .get("/api/v1/campus/inventory/movements")
      .set("Authorization", student);
    expect(studentMovements.status).toBe(200);
    expect(studentMovements.body.data.items.every(
      (movement) => String(movement.movement.issuedTo) === academicFixture.studentIds[0],
    )).toBe(true);

    await User.updateOne(
      { _id: academicFixture.studentIds[0] },
      { $set: { department: academicFixture.departmentId } },
    );
    const complaintResponse = await agent
      .post("/api/v1/campus/complaints")
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({
        category: "facilities",
        subject: "Library door needs repair",
        description: "The main library door does not close securely and needs repair.",
      });
    expect(complaintResponse.status).toBe(201);
    const complaintId = complaintResponse.body.data.complaint._id;
    const privateComplaint = await request(app)
      .get(`/api/v1/campus/complaints/${complaintId}`)
      .set("Authorization", secondStudent);
    expect(privateComplaint.status).toBe(404);
    const complaintReview = await agent
      .patch(`/api/v1/campus/complaints/${complaintId}/review`)
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "under_review", note: "Facilities team notified" });
    expect(complaintReview.status).toBe(200);
    expect(complaintReview.body.data.complaint.history).toHaveLength(2);
    const complaintResolution = await agent
      .patch(`/api/v1/campus/complaints/${complaintId}/review`)
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ status: "resolved", note: "Door lock repaired and tested" });
    expect(complaintResolution.status).toBe(200);

    const eventResponse = await agent
      .post("/api/v1/campus/events")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Integration Student Forum",
        category: "academic",
        description: "An integration test event for registered student attendees.",
        location: "Main Hall",
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        endsAt: new Date(Date.now() + 90000000).toISOString(),
        capacity: 1,
        audienceRoles: ["student"],
      });
    expect(eventResponse.status).toBe(201);
    const eventId = eventResponse.body.data.event._id;
    const eventRegistration = await agent
      .post(`/api/v1/campus/events/${eventId}/register`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(eventRegistration.status).toBe(201);
    expect(eventRegistration.body.data.event.registrationCount).toBe(1);
    expect(eventRegistration.body.data.event).not.toHaveProperty("registrations");
    const hiddenFromTeacher = await request(app)
      .get("/api/v1/campus/events")
      .set("Authorization", teacher);
    expect(hiddenFromTeacher.body.data.items).toHaveLength(0);
    const fullEvent = await agent
      .post(`/api/v1/campus/events/${eventId}/register`)
      .set("Authorization", secondStudent)
      .set("X-CSRF-Token", csrfToken);
    expect(fullEvent.status).toBe(409);
    const eventUnregister = await agent
      .post(`/api/v1/campus/events/${eventId}/unregister`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(eventUnregister.status).toBe(200);

    const announcementResponse = await agent
      .post("/api/v1/campus/announcements")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Integration student notice",
        body: "A private audience-targeted student announcement.",
        audienceRoles: ["student"],
        departmentId: academicFixture.departmentId,
      });
    expect(announcementResponse.status).toBe(201);
    const announcementId = announcementResponse.body.data.announcement._id;
    const draftInvisible = await request(app)
      .get("/api/v1/campus/announcements")
      .set("Authorization", student);
    expect(draftInvisible.body.data.items).toHaveLength(0);
    const publishedAnnouncement = await agent
      .patch(`/api/v1/campus/announcements/${announcementId}/publish`)
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken);
    expect(publishedAnnouncement.status).toBe(200);
    const studentAnnouncements = await request(app)
      .get("/api/v1/campus/announcements")
      .set("Authorization", student);
    expect(studentAnnouncements.body.data.items).toHaveLength(1);
    const teacherAnnouncements = await request(app)
      .get("/api/v1/campus/announcements")
      .set("Authorization", teacher);
    expect(teacherAnnouncements.body.data.items).toHaveLength(0);

    const hodAnnouncement = await agent
      .post("/api/v1/campus/announcements")
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Integration HOD notice",
        body: "This announcement is automatically limited to the HOD department.",
        audienceRoles: ["hod"],
      });
    expect(hodAnnouncement.status).toBe(201);
    expect(hodAnnouncement.body.data.announcement.audienceDepartment)
      .toBe(academicFixture.departmentId);
    const publishedHodAnnouncement = await agent
      .patch(`/api/v1/campus/announcements/${hodAnnouncement.body.data.announcement._id}/publish`)
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken);
    expect(publishedHodAnnouncement.status).toBe(200);
    const visibleToHod = await request(app)
      .get("/api/v1/campus/announcements")
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(visibleToHod.body.data.items.map((item) => item.title)).toContain("Integration HOD notice");
  });

  test("in-app notifications enforce audience scope and recipient-owned read state", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const admin = `Bearer ${accessTokens.admin}`;
    const principal = `Bearer ${accessTokens.principal}`;
    const hod = `Bearer ${accessTokens.hod}`;
    const student = `Bearer ${accessTokens.student}`;
    const secondStudent = `Bearer ${accessTokens.new_student}`;

    const directNotification = await agent
      .post("/api/v1/notifications")
      .set("Authorization", admin)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Integration account notice",
        body: "A private notification for one active student account.",
        category: "general",
        recipientUserId: academicFixture.studentIds[0],
      });
    expect(directNotification.status).toBe(201);
    expect(directNotification.body.data.createdCount).toBe(1);

    const studentInbox = await request(app)
      .get("/api/v1/notifications?status=unread&page=1&limit=10")
      .set("Authorization", student);
    expect(studentInbox.status).toBe(200);
    expect(studentInbox.body.data.items).toHaveLength(1);
    expect(studentInbox.body.data.unreadCount).toBe(1);
    const notificationId = studentInbox.body.data.items[0]._id;
    const otherStudentInbox = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", secondStudent);
    expect(otherStudentInbox.body.data.items).toHaveLength(0);

    const otherUserCannotChangeReadState = await agent
      .patch(`/api/v1/notifications/${notificationId}`)
      .set("Authorization", secondStudent)
      .set("X-CSRF-Token", csrfToken)
      .send({ isRead: true });
    expect(otherUserCannotChangeReadState.status).toBe(404);

    const markedRead = await agent
      .patch(`/api/v1/notifications/${notificationId}`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ isRead: true });
    expect(markedRead.status).toBe(200);
    expect(markedRead.body.data.notification.readAt).toBeTruthy();
    const unreadCount = await request(app)
      .get("/api/v1/notifications/unread-count")
      .set("Authorization", student);
    expect(unreadCount.body.data.unreadCount).toBe(0);

    const markedUnread = await agent
      .patch(`/api/v1/notifications/${notificationId}`)
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({ isRead: false });
    expect(markedUnread.status).toBe(200);
    const markAllRead = await agent
      .patch("/api/v1/notifications/read-all")
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken);
    expect(markAllRead.status).toBe(200);
    expect(markAllRead.body.data.updatedCount).toBe(1);

    const departmentBroadcast = await agent
      .post("/api/v1/notifications")
      .set("Authorization", hod)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Department student notice",
        body: "A notification targeted to students in the HOD's department.",
        audienceRole: "student",
      });
    expect(departmentBroadcast.status).toBe(201);
    expect(departmentBroadcast.body.data.createdCount).toBe(1);

    const studentTargetedInbox = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", student);
    expect(studentTargetedInbox.body.data.items.map((item) => item.title))
      .toContain("Department student notice");
    const otherDepartmentStudent = await agent
      .post("/api/v1/notifications")
      .set("Authorization", hod)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Out of scope notice",
        body: "This target must be rejected for the HOD.",
        recipientUserId: academicFixture.studentIds[1],
      });
    expect(otherDepartmentStudent.status).toBe(403);

    const principalCannotBroadcastGlobally = await agent
      .post("/api/v1/notifications")
      .set("Authorization", principal)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Global notice",
        body: "Only an administrator can use the all-active-users target.",
        allActiveUsers: true,
      });
    expect(principalCannotBroadcastGlobally.status).toBe(403);

    const studentCannotSend = await agent
      .post("/api/v1/notifications")
      .set("Authorization", student)
      .set("X-CSRF-Token", csrfToken)
      .send({
        title: "Unauthorized notice",
        body: "Students cannot send administrative notifications.",
        recipientUserId: academicFixture.studentIds[1],
      });
    expect(studentCannotSend.status).toBe(403);
  });

  test.each([
    ["PDF", "student.pdf", "application/pdf", Buffer.from("%PDF-1.7\nprivate test document")],
    ["JPEG", "student.jpg", "image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00])],
    ["PNG", "student.png", "image/png", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])],
    [
      "DOCX",
      "student.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      Buffer.from(
        "UEsDBBQAAAAIAJ2QfV0RvUmfdwAAAJgAAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbD2OQQ7CMAwEv1L1ikg+kPbCHTjwAStxkKXYjpzQwu9pQepxtTujDY9PxTaH24JmlHC4g/UrME6jX9WSTxpfjNLdm8s4XFT6FnZoGqHWQhE6qfhFktOKsq2yGkNvZ82ZIh78bqumEVsjeXJxR8NAcvrp/Rz8/9AXUEsDBBQAAAAIAJ2QfV32kku1XAAAAGoAAAARAAAAd29yZC9kb2N1bWVudC54bWxFzEEKgCAQQNGrRAdookULMe9iaiU4M+IY1u1z1/Lz4OumPLsbA9XhwUSi2jZetWYFIO4KaGXiHKjbwQVt7VlOaFx8LuyCSKQTEyzzvALaSKPRTe3s3wGMhv9uPlBLAQIUABQAAAAIAJ2QfV0RvUmfdwAAAJgAAAATAAAAAAAAAAAAAAAAAAAAAABbQ29udGVudF9UeXBlc10ueG1sUEsBAhQAFAAAAAgAnZB9XfaSS7VcAAAAagAAABEAAAAAAAAAAAAAAAAAqAAAAHdvcmQvZG9jdW1lbnQueG1sUEsFBgAAAAACAAIAgAAAADMBAAAAAA==",
        "base64",
      ),
    ],
  ])("accepts private %s documents after checking file content", async (_type, filename, contentType, file) => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const response = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrf.body.data.csrfToken)
      .field("category", "other")
      .attach("file", file, { filename, contentType });

    expect(response.status).toBe(201);
    expect(response.body.data.document).toMatchObject({
      originalName: filename,
      mimeType: contentType,
      category: "other",
    });
    expect(response.body.data.document).not.toHaveProperty("storageKey");
    expect(response.body.data.document).not.toHaveProperty("filePath");

    const studentDownload = await request(app)
      .get(`/api/v1/documents/${response.body.data.document._id}/download`)
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .buffer(true)
      .parse(parseBinaryResponse);
    expect(studentDownload.status).toBe(200);
    expect(studentDownload.headers["content-disposition"]).toContain("attachment");
    expect(studentDownload.headers["x-content-type-options"]).toBe("nosniff");
    expect(studentDownload.headers["content-type"]).toBe(contentType);
    expect(studentDownload.body.equals(file)).toBe(true);

    const unrelatedStudent = await request(app)
      .get(`/api/v1/documents/${response.body.data.document._id}/download`)
      .set("Authorization", `Bearer ${accessTokens.teacher}`);
    expect(unrelatedStudent.status).toBe(404);
  });

  test("document access respects department and category scope, with metadata filters intersected", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;
    const studentDocument = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrfToken)
      .field("category", "identity")
      .attach("file", Buffer.from("%PDF-1.7\nidentity document"), {
        filename: "identity.pdf",
        contentType: "application/pdf",
      });
    expect(studentDocument.status).toBe(201);
    const documentId = studentDocument.body.data.document._id;

    const hodList = await request(app)
      .get("/api/v1/documents?category=identity")
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodList.status).toBe(200);
    expect(hodList.body.data.items.map((item) => item._id)).toContain(documentId);

    const otherOwnerFilter = await request(app)
      .get(`/api/v1/documents?ownerUserId=${academicFixture.studentIds[1]}`)
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(otherOwnerFilter.body.data.items).toHaveLength(0);

    const officerDocument = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.admin}`)
      .set("X-CSRF-Token", csrfToken)
      .field("category", "admission")
      .field("ownerUserId", academicFixture.studentIds[0])
      .attach("file", Buffer.from("%PDF-1.7\nadmission record"), {
        filename: "admission.pdf",
        contentType: "application/pdf",
      });
    expect(officerDocument.status).toBe(201);
    const activeAdmissionOfficer = new User({
      name: "Documents admission officer",
      email: "documents-admission@integration.invalid",
      role: "admission_officer",
      permissions: [],
      status: "active",
    });
    await activeAdmissionOfficer.setPassword(testPassword);
    await activeAdmissionOfficer.save();
    const officerList = await request(app)
      .get("/api/v1/documents?category=admission")
      .set("Authorization", `Bearer ${signAccessToken(activeAdmissionOfficer)}`);
    expect(officerList.body.data.items.map((item) => item._id))
      .toContain(officerDocument.body.data.document._id);

    const financeDocument = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.admin}`)
      .set("X-CSRF-Token", csrfToken)
      .field("category", "finance")
      .field("ownerUserId", academicFixture.studentIds[0])
      .attach("file", Buffer.from("%PDF-1.7\nfinance record"), {
        filename: "finance.pdf",
        contentType: "application/pdf",
      });
    expect(financeDocument.status).toBe(201);
    const accountantCanReadFinance = await request(app)
      .get(`/api/v1/documents/${financeDocument.body.data.document._id}/download`)
      .set("Authorization", `Bearer ${accessTokens.accountant}`);
    expect(accountantCanReadFinance.status).toBe(200);
    const hodCannotReadFinance = await request(app)
      .get(`/api/v1/documents/${financeDocument.body.data.document._id}/download`)
      .set("Authorization", `Bearer ${accessTokens.hod}`);
    expect(hodCannotReadFinance.status).toBe(404);

    const accountantCannotReadAdmission = await request(app)
      .get(`/api/v1/documents/${officerDocument.body.data.document._id}/download`)
      .set("Authorization", `Bearer ${accessTokens.accountant}`);
    expect(accountantCannotReadAdmission.status).toBe(404);

    const hodCannotUploadForAnotherDepartment = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken)
      .field("category", "academic")
      .field("ownerUserId", (await User.findOne({ role: "principal" }))._id.toString())
      .attach("file", Buffer.from("%PDF-1.7\nout of scope"), {
        filename: "out-of-scope.pdf",
        contentType: "application/pdf",
      });
    expect(hodCannotUploadForAnotherDepartment.status).toBe(403);

    const hodCannotUploadFinance = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.hod}`)
      .set("X-CSRF-Token", csrfToken)
      .field("category", "finance")
      .field("ownerUserId", academicFixture.studentIds[0])
      .attach("file", Buffer.from("%PDF-1.7\nrestricted finance"), {
        filename: "restricted-finance.pdf",
        contentType: "application/pdf",
      });
    expect(hodCannotUploadFinance.status).toBe(403);
  });

  test("document uploads reject spoofed, malformed, oversized, unauthenticated, and CSRF-free requests", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/v1/auth/csrf");
    const csrfToken = csrf.body.data.csrfToken;

    const missingAuthentication = await request(app)
      .post("/api/v1/documents")
      .attach("file", Buffer.from("%PDF-1.7"), {
        filename: "unauthenticated.pdf",
        contentType: "application/pdf",
      });
    expect(missingAuthentication.status).toBe(401);

    const missingCsrf = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .attach("file", Buffer.from("%PDF-1.7"), {
        filename: "no-csrf.pdf",
        contentType: "application/pdf",
      });
    expect(missingCsrf.status).toBe(403);

    const mismatchedSignature = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrfToken)
      .attach("file", Buffer.from("%PDF-1.7\nnot a png"), {
        filename: "spoofed.png",
        contentType: "image/png",
      });
    expect(mismatchedSignature.status).toBe(422);

    const malformedDocx = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrfToken)
      .attach("file", Buffer.from([0x50, 0x4b, 0x03, 0x04]), {
        filename: "malformed.docx",
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
    expect(malformedDocx.status).toBe(422);

    const unsupportedFile = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrfToken)
      .attach("file", Buffer.from("executable"), {
        filename: "unsupported.exe",
        contentType: "application/octet-stream",
      });
    expect(unsupportedFile.status).toBe(422);

    const oversized = await agent
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .set("X-CSRF-Token", csrfToken)
      .attach("file", Buffer.alloc(10 * 1024 * 1024 + 1, 0x41), {
        filename: "oversized.pdf",
        contentType: "application/pdf",
      });
    expect(oversized.status).toBe(413);
  });

  test("audit logs capture authenticated writes privately and are administrator-only", async () => {
    const student = await User.findOne({ email: "student@integration.invalid" }).select("_id");
    const failedWrite = await request(app)
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${accessTokens.student}`)
      .send({ sensitiveField: "must-not-be-recorded" });
    expect(failedWrite.status).toBe(403);

    const event = await waitForAuditEvent({
      actor: student._id,
      method: "POST",
      statusCode: 403,
      correlationId: failedWrite.headers["x-correlation-id"],
    });
    expect(event).toMatchObject({
      actorRole: "student",
      method: "POST",
      outcome: "failure",
      statusCode: 403,
      resource: "/api/v1/documents",
      correlationId: expect.any(String),
    });
    expect(event).not.toHaveProperty("sensitiveField");
    expect(event).not.toHaveProperty("requestBody");
    expect(event).not.toHaveProperty("headers");

    const query = new URLSearchParams({
      actorId: String(student._id),
      method: "POST",
      statusCode: "403",
      resource: event.resource,
    });
    const adminList = await request(app)
      .get(`/api/v1/audit-logs?${query}`)
      .set("Authorization", `Bearer ${accessTokens.admin}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.items.map((item) => item._id)).toContain(String(event._id));

    const adminDetail = await request(app)
      .get(`/api/v1/audit-logs/${event._id}`)
      .set("Authorization", `Bearer ${accessTokens.admin}`);
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.data.auditLog).not.toHaveProperty("sensitiveField");

    const studentCannotReadAuditLogs = await request(app)
      .get("/api/v1/audit-logs")
      .set("Authorization", `Bearer ${accessTokens.student}`);
    expect(studentCannotReadAuditLogs.status).toBe(403);

    await AuditLog.init();
    const indexes = await AuditLog.collection.indexes();
    expect(indexes.some(
      (index) => index.key.createdAt === 1 && index.expireAfterSeconds === 90 * 24 * 60 * 60,
    )).toBe(true);
  });
});
