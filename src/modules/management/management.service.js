import { AppError } from '../../utils/errors.js';
import { ClassSection, Course, Department, Enrollment } from '../academic/academic.model.js';
import { AdmissionApplication } from '../admissions/admission.model.js';
import { AttendanceSession } from '../attendance/attendance.model.js';
import { Exam, ExamMark } from '../exams/exam.model.js';
import { EmployeeProfile, LeaveRequest } from '../hr/hr.model.js';
import { Invoice } from '../finance/finance.model.js';
import { User } from '../users/user.model.js';

function emptyAttendanceStats() {
  return {
    sessions: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    attendanceRate: null,
  };
}

function emptyExamStats() {
  return { publishedExams: 0, marksRecorded: 0, averagePercentage: null };
}

function emptyAdmissionCounts() {
  return { submitted: 0, under_review: 0, accepted: 0, rejected: 0 };
}

async function getAcademicScope(departmentId, academicYear) {
  const courseFilter = departmentId ? { department: departmentId } : {};
  const courseIds = await Course.distinct('_id', courseFilter);
  const classFilter = { course: { $in: courseIds } };
  if (academicYear) classFilter.academicYear = academicYear;
  const classIds = await ClassSection.distinct('_id', classFilter);
  return { courseIds, classIds };
}

async function getAttendanceStats(classIds) {
  if (!classIds.length) return emptyAttendanceStats();
  const [sessions, [rollup = {}]] = await Promise.all([
    AttendanceSession.countDocuments({ classSection: { $in: classIds } }),
    AttendanceSession.aggregate([
      { $match: { classSection: { $in: classIds } } },
      { $unwind: '$records' },
      {
        $group: {
          _id: null,
          present: { $sum: { $cond: [{ $eq: ['$records.status', 'present'] }, 1, 0] } },
          absent: { $sum: { $cond: [{ $eq: ['$records.status', 'absent'] }, 1, 0] } },
          late: { $sum: { $cond: [{ $eq: ['$records.status', 'late'] }, 1, 0] } },
          excused: { $sum: { $cond: [{ $eq: ['$records.status', 'excused'] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const eligible = (rollup.present || 0) + (rollup.absent || 0) + (rollup.late || 0);
  return {
    sessions,
    present: rollup.present || 0,
    absent: rollup.absent || 0,
    late: rollup.late || 0,
    excused: rollup.excused || 0,
    attendanceRate: eligible
      ? Number((((rollup.present + rollup.late) / eligible) * 100).toFixed(2))
      : null,
  };
}

async function getExamStats(classIds) {
  if (!classIds.length) return emptyExamStats();
  const exams = await Exam.find({ classSection: { $in: classIds }, status: 'published' })
    .select('_id')
    .lean();
  if (!exams.length) return emptyExamStats();
  const [rollup = {}] = await ExamMark.aggregate([
    { $match: { exam: { $in: exams.map((exam) => exam._id) } } },
    {
      $lookup: {
        from: Exam.collection.name,
        localField: 'exam',
        foreignField: '_id',
        as: 'exam',
      },
    },
    { $unwind: '$exam' },
    {
      $group: {
        _id: null,
        marksRecorded: { $sum: 1 },
        averagePercentage: {
          $avg: { $multiply: [{ $divide: ['$marks', '$exam.maxMarks'] }, 100] },
        },
      },
    },
  ]);
  return {
    publishedExams: exams.length,
    marksRecorded: rollup.marksRecorded || 0,
    averagePercentage: rollup.averagePercentage === undefined
      ? null
      : Number(rollup.averagePercentage.toFixed(2)),
  };
}

async function getFinanceTotals(classIds) {
  if (!classIds.length) return [];
  return Invoice.aggregate([
    { $match: { classSection: { $in: classIds } } },
    {
      $group: {
        _id: '$currency',
        invoiceCount: { $sum: 1 },
        billedMinor: { $sum: '$amountMinor' },
        paidMinor: { $sum: '$paidAmountMinor' },
        pendingMinor: { $sum: '$pendingAmountMinor' },
        outstandingMinor: { $sum: { $subtract: ['$amountMinor', '$paidAmountMinor'] } },
      },
    },
    {
      $project: {
        _id: 0,
        currency: '$_id',
        invoiceCount: 1,
        billedMinor: 1,
        paidMinor: 1,
        pendingMinor: 1,
        outstandingMinor: 1,
      },
    },
    { $sort: { currency: 1 } },
  ]);
}

async function getAdmissionCounts(courseIds, academicYear) {
  if (!courseIds.length) return emptyAdmissionCounts();
  const match = { course: { $in: courseIds } };
  if (academicYear) match.academicYear = academicYear;
  const rows = await AdmissionApplication.aggregate([
    { $match: match },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  return rows.reduce((counts, row) => ({ ...counts, [row._id]: row.count }), emptyAdmissionCounts());
}

async function getAcademicMetrics({ departmentId, academicYear }) {
  const { courseIds, classIds } = await getAcademicScope(departmentId, academicYear);
  const [
    activeCourses,
    activeClasses,
    activeEnrollments,
    enrolledStudentIds,
    attendance,
    examinations,
    financeByCurrency,
    admissionCounts,
  ] = await Promise.all([
    Course.countDocuments({
      ...(departmentId ? { department: departmentId } : {}),
      status: 'active',
    }),
    ClassSection.countDocuments({ _id: { $in: classIds }, status: 'active' }),
    Enrollment.countDocuments({ classSection: { $in: classIds }, status: 'active' }),
    Enrollment.distinct('student', { classSection: { $in: classIds }, status: 'active' }),
    getAttendanceStats(classIds),
    getExamStats(classIds),
    getFinanceTotals(classIds),
    getAdmissionCounts(courseIds, academicYear),
  ]);
  const activeEnrolledStudents = await User.countDocuments({
    _id: { $in: enrolledStudentIds },
    role: 'student',
    status: 'active',
  });
  return {
    courseIds,
    classIds,
    activeCourses,
    activeClasses,
    activeEnrollments,
    activeEnrolledStudents,
    attendance,
    examinations,
    financeByCurrency,
    admissionCounts,
  };
}

export async function getInstitutionOverview(query) {
  const metrics = await getAcademicMetrics({ academicYear: query.academicYear });
  const [
    activeDepartments,
    activeStudentAccounts,
    activeStaffAccounts,
    pendingLeaveRequests,
  ] = await Promise.all([
    Department.countDocuments({ status: 'active' }),
    User.countDocuments({ role: 'student', status: 'active' }),
    User.countDocuments({ role: { $ne: 'student' }, status: 'active' }),
    LeaveRequest.countDocuments({ status: 'pending' }),
  ]);
  return {
    generatedAt: new Date(),
    academicYear: query.academicYear || null,
    summary: {
      activeDepartments,
      activeCourses: metrics.activeCourses,
      activeClassSections: metrics.activeClasses,
      activeStudentAccounts,
      activeStaffAccounts,
      activeEnrollments: metrics.activeEnrollments,
      activeEnrolledStudents: metrics.activeEnrolledStudents,
      attendance: metrics.attendance,
      examinations: metrics.examinations,
      financeByCurrency: metrics.financeByCurrency,
      admissions: metrics.admissionCounts,
      pendingLeaveRequests,
    },
  };
}

export async function getDepartmentPerformance(user, query) {
  let departmentId = query.departmentId;
  if (user.role === 'hod') {
    if (!user.department) throw new AppError('HOD account has no assigned department', 403);
    departmentId = user.department;
  } else if (!departmentId) {
    throw new AppError('departmentId is required for this report', 422);
  }

  const department = await Department.findById(departmentId).lean();
  if (!department) throw new AppError('Department not found', 404);
  const metrics = await getAcademicMetrics({ departmentId: department._id, academicYear: query.academicYear });
  const assignedStaffIds = await User.distinct('_id', {
    department: department._id,
    role: { $ne: 'student' },
    status: 'active',
  });
  const profiledStaffIds = await EmployeeProfile.distinct('user', {
    department: department._id,
    status: 'active',
  });
  const staffIds = [...new Set([...assignedStaffIds, ...profiledStaffIds].map(String))];
  const activeStaff = await User.countDocuments({
    _id: { $in: staffIds },
    role: { $ne: 'student' },
    status: 'active',
  });
  return {
    generatedAt: new Date(),
    academicYear: query.academicYear || null,
    department: { _id: department._id, name: department.name, code: department.code },
    metrics: {
      activeCourses: metrics.activeCourses,
      activeClassSections: metrics.activeClasses,
      activeStudentAccounts: metrics.activeEnrolledStudents,
      activeStaffAccounts: activeStaff,
      activeEnrollments: metrics.activeEnrollments,
      attendance: metrics.attendance,
      examinations: metrics.examinations,
      financeByCurrency: metrics.financeByCurrency,
      admissions: metrics.admissionCounts,
    },
  };
}
