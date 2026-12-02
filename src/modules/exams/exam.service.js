import { AppError } from '../../utils/errors.js';
import {
  ClassSection,
  Course,
  Enrollment,
  TeachingAssignment,
} from '../academic/academic.model.js';
import { User } from '../users/user.model.js';
import { Exam, ExamMark } from './exam.model.js';

const broadReadRoles = ['admin', 'principal', 'vice_principal', 'exam_officer'];

function forbidden() {
  throw new AppError('You do not have permission to access this examination record', 403);
}

async function ensureTeacherAssigned(user, classSectionId) {
  if (user.role !== 'teacher') forbidden();
  if (!await TeachingAssignment.exists({ teacher: user._id, classSection: classSectionId })) forbidden();
}

async function ensureExamRead(user, exam) {
  if (broadReadRoles.includes(user.role)) return;
  const classSectionId = exam.classSection?._id || exam.classSection;
  const classSection = await ClassSection.findById(classSectionId).lean();
  if (!classSection) throw new AppError('Class section not found', 404);
  if (user.role === 'hod') {
    const course = await Course.findById(classSection.course).select('department').lean();
    if (course && user.department && String(course.department) === String(user.department)) return;
  }
  if (user.role === 'teacher') return ensureTeacherAssigned(user, classSection._id);
  forbidden();
}

async function paginated(Model, filter, query, populate = []) {
  let find = Model.find(filter)
    .sort({ examDate: -1, createdAt: -1 })
    .skip((query.page - 1) * query.limit)
    .limit(query.limit);
  for (const path of populate) find = find.populate(path);
  const [items, total] = await Promise.all([find.lean(), Model.countDocuments(filter)]);
  return { items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}

export async function listExams(user, query) {
  const filter = {};
  if (query.classSectionId) filter.classSection = query.classSectionId;
  if (query.status) filter.status = query.status;
  if (user.role === 'teacher') {
    const assigned = await TeachingAssignment.distinct('classSection', { teacher: user._id });
    filter.classSection = { ...(filter.classSection ? { $eq: filter.classSection } : {}), $in: assigned };
  } else if (user.role === 'student') {
    const enrolled = await Enrollment.distinct('classSection', { student: user._id });
    filter.classSection = { ...(filter.classSection ? { $eq: filter.classSection } : {}), $in: enrolled };
    filter.status = 'published';
  } else if (user.role === 'hod') {
    const courses = await Course.distinct('_id', { department: user.department });
    const classes = await ClassSection.distinct('_id', { course: { $in: courses } });
    filter.classSection = { ...(filter.classSection ? { $eq: filter.classSection } : {}), $in: classes };
  }
  return paginated(
    Exam,
    filter,
    query,
    [{ path: 'classSection', select: 'name academicYear term course', populate: { path: 'course', select: 'code name department' } }],
  );
}

export async function createExam(input, user) {
  const classSection = await ClassSection.findById(input.classSectionId).select('status').lean();
  if (!classSection || classSection.status !== 'active') throw new AppError('Active class section not found', 404);
  const { classSectionId, ...exam } = input;
  return Exam.create({ ...exam, classSection: classSectionId, createdBy: user._id });
}

export async function changeExamState(id, action, user) {
  const exam = await Exam.findById(id);
  if (!exam) throw new AppError('Examination not found', 404);

  if (action === 'open') {
    if (exam.status !== 'draft') throw new AppError('Only draft examinations can be opened', 409);
    exam.roster = await Enrollment.distinct('student', {
      classSection: exam.classSection,
      status: 'active',
    });
    if (exam.roster.length === 0) throw new AppError('Cannot open an examination with no enrolled students', 409);
    exam.status = 'open';
    await exam.save();
    return exam;
  }

  if (exam.status !== 'open') throw new AppError('Only open examinations can be published', 409);
  const expectedStudents = exam.roster;
  if (expectedStudents.length === 0) throw new AppError('Cannot publish an examination with no enrolled students', 409);

  const marks = await ExamMark.find({ exam: exam._id }).select('student').lean();
  const actualStudents = new Set(marks.map((mark) => String(mark.student)));
  if (
    actualStudents.size !== expectedStudents.length ||
    expectedStudents.some((studentId) => !actualStudents.has(String(studentId)))
  ) {
    throw new AppError('Every active enrolled student must have marks before publication', 409);
  }
  exam.status = 'published';
  exam.publishedBy = user._id;
  exam.publishedAt = new Date();
  await exam.save();
  return exam;
}

export async function upsertStudentMark(examId, studentId, input, user) {
  const [exam, student] = await Promise.all([
    Exam.findById(examId),
    User.findById(studentId).select('role status').lean(),
  ]);
  if (!exam) throw new AppError('Examination not found', 404);
  if (exam.status !== 'open') throw new AppError('Marks can only be recorded for an open examination', 409);
  await ensureTeacherAssigned(user, exam.classSection);
  if (!student || student.role !== 'student' || student.status !== 'active') {
    throw new AppError('Active student account not found', 404);
  }
  if (!exam.roster.some((rosterStudent) => String(rosterStudent) === String(student._id))) {
    throw new AppError('Student is not on this examination roster', 404);
  }
  if (input.marks > exam.maxMarks) {
    throw new AppError('Marks cannot exceed the examination maximum', 422);
  }

  let mark = await ExamMark.findOne({ exam: exam._id, student: student._id });
  if (!mark) {
    if (input.reason) throw new AppError('A correction reason is only valid when changing existing marks', 422);
    mark = await ExamMark.create({
      exam: exam._id,
      student: student._id,
      marks: input.marks,
      remarks: input.remarks,
      markedBy: user._id,
    });
    return mark;
  }
  if (mark.marks === input.marks && mark.remarks === input.remarks) {
    throw new AppError('Submitted marks are unchanged', 409);
  }
  if (!input.reason) throw new AppError('A reason is required to correct submitted marks', 422);
  mark.corrections.push({
    previousMarks: mark.marks,
    nextMarks: input.marks,
    previousRemarks: mark.remarks,
    nextRemarks: input.remarks,
    reason: input.reason,
    changedBy: user._id,
  });
  mark.marks = input.marks;
  mark.remarks = input.remarks;
  mark.markedBy = user._id;
  await mark.save();
  return mark;
}

export async function listExamMarks(examId, user) {
  const exam = await Exam.findById(examId).lean();
  if (!exam) throw new AppError('Examination not found', 404);
  await ensureExamRead(user, exam);
  const marks = await ExamMark.find({ exam: exam._id })
    .sort({ student: 1 })
    .populate('student', 'name email role')
    .populate('markedBy', 'name email role')
    .populate('corrections.changedBy', 'name email role')
    .lean();
  return marks.map((mark) => ({
    ...mark,
    percentage: Number(((mark.marks / exam.maxMarks) * 100).toFixed(2)),
    passed: mark.marks >= exam.passMarks,
  }));
}

export async function listMyResults(user, query) {
  const classSections = await Enrollment.distinct('classSection', { student: user._id });
  const filter = { classSection: { $in: classSections }, status: 'published' };
  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .sort({ examDate: -1, createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate({
        path: 'classSection',
        select: 'name academicYear term course',
        populate: { path: 'course', select: 'code name department' },
      })
      .lean(),
    Exam.countDocuments(filter),
  ]);
  const marks = await ExamMark.find({
    student: user._id,
    exam: { $in: exams.map((exam) => exam._id) },
  }).lean();
  const marksByExam = new Map(marks.map((mark) => [String(mark.exam), mark]));
  const items = exams.flatMap((exam) => {
    const mark = marksByExam.get(String(exam._id));
    if (!mark) return [];
    return [{
      ...mark,
      exam,
      percentage: Number(((mark.marks / exam.maxMarks) * 100).toFixed(2)),
      passed: mark.marks >= exam.passMarks,
    }];
  });
  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}
