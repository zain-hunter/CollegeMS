import { AppError } from '../../utils/errors.js';
import {
  ClassSection,
  Course,
  Department,
  Enrollment,
  TeachingAssignment,
} from './academic.model.js';
import { User } from '../users/user.model.js';

const broadReadRoles = ['admin', 'principal', 'vice_principal', 'exam_officer', 'admission_officer'];
const broadManageRoles = ['admin', 'principal', 'vice_principal'];

function forbidden() {
  throw new AppError('You do not have permission to access this academic record', 403);
}

function ensureDepartmentManager(user, departmentId) {
  if (broadManageRoles.includes(user.role)) return;
  if (user.role === 'hod' && user.department && String(user.department) === String(departmentId)) return;
  forbidden();
}

async function classIdsForUser(user) {
  if (user.role === 'teacher') {
    return TeachingAssignment.distinct('classSection', { teacher: user._id });
  }
  if (user.role === 'student') {
    return Enrollment.distinct('classSection', { student: user._id, status: 'active' });
  }
  return [];
}

async function courseIdsForUser(user) {
  const classIds = await classIdsForUser(user);
  return ClassSection.distinct('course', { _id: { $in: classIds }, status: 'active' });
}

async function ensureCourseRead(user, course) {
  if (broadReadRoles.includes(user.role)) return;
  const departmentId = course.department?._id || course.department;
  if (user.role === 'hod' && user.department && String(user.department) === String(departmentId)) return;
  if (user.role === 'teacher') {
    const classes = await TeachingAssignment.distinct('classSection', { teacher: user._id });
    if (await ClassSection.exists({ course: course._id, _id: { $in: classes } })) return;
  }
  if (user.role === 'student') {
    const classes = await Enrollment.distinct('classSection', { student: user._id, status: 'active' });
    if (await ClassSection.exists({ course: course._id, _id: { $in: classes }, status: 'active' })) return;
  }
  forbidden();
}

async function ensureClassRead(user, classSection) {
  if (broadReadRoles.includes(user.role)) return;
  const courseId = classSection.course?._id || classSection.course;
  const course = await Course.findById(courseId).select('department').lean();
  if (user.role === 'hod' && course && user.department && String(user.department) === String(course.department)) return;
  if (
    user.role === 'teacher' &&
    await TeachingAssignment.exists({ teacher: user._id, classSection: classSection._id })
  ) return;
  if (
    user.role === 'student' &&
    await Enrollment.exists({ student: user._id, classSection: classSection._id, status: 'active' })
  ) return;
  forbidden();
}

async function ensureClassManager(user, classSection) {
  const course = await Course.findById(classSection.course).select('department').lean();
  if (!course) throw new AppError('Course not found', 404);
  ensureDepartmentManager(user, course.department);
  return course;
}

async function paginated(Model, filter, { page, limit }, sort, populate) {
  let query = Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  for (const path of populate || []) query = query.populate(path);
  const [items, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function listDepartments(user, query) {
  const filter = {};
  if (user.role === 'hod') filter._id = user.department;
  if (query.status) filter.status = query.status;
  return paginated(Department, filter, query, { name: 1 });
}

export async function createDepartment(input) {
  return Department.create(input);
}

export async function getDepartment(id, user) {
  const department = await Department.findById(id).lean();
  if (!department) throw new AppError('Department not found', 404);
  if (user.role === 'hod' && String(user.department) !== String(department._id)) forbidden();
  return department;
}

export async function updateDepartment(id, input) {
  const department = await Department.findByIdAndUpdate(id, { $set: input }, {
    new: true,
    runValidators: true,
  });
  if (!department) throw new AppError('Department not found', 404);
  return department;
}

export async function listCourses(user, query) {
  const filter = {};
  if (query.departmentId) filter.department = query.departmentId;
  if (query.status) filter.status = query.status;
  if (user.role === 'hod') filter.department = user.department;
  if (user.role === 'teacher' || user.role === 'student') {
    filter._id = { $in: await courseIdsForUser(user) };
  }
  return paginated(Course, filter, query, { code: 1 }, [
    { path: 'department', select: 'name code' },
  ]);
}

export async function createCourse(input, user) {
  const department = await Department.findById(input.departmentId).select('status').lean();
  if (!department) throw new AppError('Department not found', 404);
  if (department.status !== 'active') throw new AppError('Cannot add a course to an inactive department', 409);
  ensureDepartmentManager(user, input.departmentId);
  const { departmentId, ...course } = input;
  return Course.create({ ...course, department: departmentId });
}

export async function getCourse(id, user) {
  const course = await Course.findById(id).populate('department', 'name code').lean();
  if (!course) throw new AppError('Course not found', 404);
  await ensureCourseRead(user, course);
  return course;
}

export async function updateCourse(id, input, user) {
  const current = await Course.findById(id);
  if (!current) throw new AppError('Course not found', 404);
  ensureDepartmentManager(user, current.department);
  if (input.departmentId) {
    const department = await Department.findById(input.departmentId).select('status').lean();
    if (!department) throw new AppError('Department not found', 404);
    if (department.status !== 'active') throw new AppError('Cannot move a course to an inactive department', 409);
    ensureDepartmentManager(user, input.departmentId);
  }
  const changes = { ...input };
  if (changes.departmentId) {
    changes.department = changes.departmentId;
    delete changes.departmentId;
  }
  Object.assign(current, changes);
  await current.save();
  return current;
}

export async function listClasses(user, query) {
  const filter = {};
  if (query.courseId) filter.course = query.courseId;
  if (query.status) filter.status = query.status;
  if (user.role === 'hod') {
    const courseIds = await Course.distinct('_id', { department: user.department });
    filter.course = { $in: courseIds };
  } else if (user.role === 'teacher' || user.role === 'student') {
    filter._id = { $in: await classIdsForUser(user) };
  }
  return paginated(
    ClassSection,
    filter,
    query,
    { academicYear: -1, term: 1, name: 1 },
    [{ path: 'course', select: 'code name department', populate: { path: 'department', select: 'code name' } }],
  );
}

export async function createClass(input, user) {
  const course = await Course.findById(input.courseId).select('department status').lean();
  if (!course) throw new AppError('Course not found', 404);
  if (course.status !== 'active') throw new AppError('Cannot add a class to an inactive course', 409);
  ensureDepartmentManager(user, course.department);
  const { courseId, ...section } = input;
  return ClassSection.create({ ...section, course: courseId });
}

export async function getClass(id, user) {
  const classSection = await ClassSection.findById(id)
    .populate({ path: 'course', select: 'code name department', populate: { path: 'department', select: 'code name' } })
    .lean();
  if (!classSection) throw new AppError('Class section not found', 404);
  await ensureClassRead(user, classSection);
  return classSection;
}

export async function updateClass(id, input, user) {
  const current = await ClassSection.findById(id);
  if (!current) throw new AppError('Class section not found', 404);
  await ensureClassManager(user, current);
  if (input.courseId) {
    const course = await Course.findById(input.courseId).select('department status').lean();
    if (!course) throw new AppError('Course not found', 404);
    if (course.status !== 'active') throw new AppError('Cannot move a class to an inactive course', 409);
    ensureDepartmentManager(user, course.department);
  }
  const changes = { ...input };
  if (changes.courseId) {
    changes.course = changes.courseId;
    delete changes.courseId;
  }
  Object.assign(current, changes);
  await current.save();
  return current;
}

export async function listEnrollments(user, query) {
  const filter = {};
  if (query.classSectionId) filter.classSection = query.classSectionId;
  if (query.status) filter.status = query.status;
  if (user.role === 'student') filter.student = user._id;
  if (user.role === 'teacher') filter.classSection = { $in: await classIdsForUser(user) };
  if (user.role === 'hod') {
    const courseIds = await Course.distinct('_id', { department: user.department });
    const classIds = await ClassSection.distinct('_id', { course: { $in: courseIds } });
    filter.classSection = { $in: classIds };
  }
  return paginated(
    Enrollment,
    filter,
    query,
    { createdAt: -1 },
    [
      { path: 'student', select: 'name email role status' },
      { path: 'classSection', select: 'name academicYear term course', populate: { path: 'course', select: 'code name department' } },
    ],
  );
}

export async function createEnrollment(input) {
  const [student, classSection] = await Promise.all([
    User.findById(input.studentId).select('role status').lean(),
    ClassSection.findById(input.classSectionId).select('status capacity').lean(),
  ]);
  if (!student || student.role !== 'student') throw new AppError('Active student account not found', 404);
  if (student.status !== 'active') throw new AppError('Student account is not active', 409);
  if (!classSection || classSection.status !== 'active') throw new AppError('Active class section not found', 404);
  const currentCount = await Enrollment.countDocuments({ classSection: classSection._id, status: 'active' });
  if (currentCount >= classSection.capacity) throw new AppError('Class section is at capacity', 409);
  return Enrollment.create({ student: student._id, classSection: classSection._id });
}

export async function updateEnrollment(id, input) {
  const enrollment = await Enrollment.findByIdAndUpdate(id, { $set: input }, {
    new: true,
    runValidators: true,
  });
  if (!enrollment) throw new AppError('Enrollment not found', 404);
  return enrollment;
}

export async function listTeachingAssignments(user, query) {
  const filter = {};
  if (query.classSectionId) filter.classSection = query.classSectionId;
  if (user.role === 'teacher') filter.teacher = user._id;
  if (user.role === 'hod') {
    const courseIds = await Course.distinct('_id', { department: user.department });
    const classIds = await ClassSection.distinct('_id', { course: { $in: courseIds } });
    filter.classSection = { $in: classIds };
  }
  return paginated(
    TeachingAssignment,
    filter,
    query,
    { createdAt: -1 },
    [
      { path: 'teacher', select: 'name email role status' },
      { path: 'classSection', select: 'name academicYear term course', populate: { path: 'course', select: 'code name department' } },
    ],
  );
}

export async function createTeachingAssignment(input, user) {
  const [teacher, classSection] = await Promise.all([
    User.findById(input.teacherId).select('role status').lean(),
    ClassSection.findById(input.classSectionId).select('course status').lean(),
  ]);
  if (!teacher || teacher.role !== 'teacher') throw new AppError('Active teacher account not found', 404);
  if (teacher.status !== 'active') throw new AppError('Teacher account is not active', 409);
  if (!classSection || classSection.status !== 'active') throw new AppError('Active class section not found', 404);
  await ensureClassManager(user, classSection);
  return TeachingAssignment.create({
    teacher: teacher._id,
    classSection: classSection._id,
    assignedBy: user._id,
  });
}

export async function deleteTeachingAssignment(id, user) {
  const assignment = await TeachingAssignment.findById(id).select('classSection').lean();
  if (!assignment) throw new AppError('Teaching assignment not found', 404);
  const classSection = await ClassSection.findById(assignment.classSection);
  if (!classSection) throw new AppError('Class section not found', 404);
  await ensureClassManager(user, classSection);
  await TeachingAssignment.deleteOne({ _id: assignment._id });
}
