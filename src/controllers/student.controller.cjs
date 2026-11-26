const mongoose = require("mongoose");
const { ApiError } = require("../utils/errors.cjs");
const { asyncHandler } = require("../utils/asyncHandler.cjs");
const { parsePagination, buildPagination } = require("../utils/pagination.cjs");
const { validateStudentFields } = require("../utils/validation.cjs");
const { findFacultyOr404, ensureValidId } = require("./faculty.controller.cjs");

function getStudentOr404(faculty, studentId) {
  ensureValidId(studentId);

  const student = faculty.students.id(studentId);

  if (!student) {
    throw new ApiError(404, "Estudiante no encontrado en esta facultad.");
  }

  return student;
}

function ensureStudentIsUnique(faculty, student, excludeStudentId = null) {
  const excluded = excludeStudentId ? String(excludeStudentId) : null;

  const duplicatedEmail = faculty.students.some(
    (current) =>
      current.email === student.email && String(current._id) !== excluded,
  );

  if (duplicatedEmail) {
    throw new ApiError(
      400,
      `Ya existe un estudiante con el correo "${student.email}" en esta facultad.`,
    );
  }

  const duplicatedDocument = faculty.students.some(
    (current) =>
      current.document === student.document && String(current._id) !== excluded,
  );

  if (duplicatedDocument) {
    throw new ApiError(
      400,
      `Ya existe un estudiante con el documento "${student.document}" en esta facultad.`,
    );
  }
}

/** GET /faculties/:id/students?page=1&limit=10 */
const listStudents = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const { page, limit, skip } = parsePagination(req.query);

  const total = faculty.students.length;
  const data = faculty.students
    .slice(skip, skip + limit)
    .map((student) => student.toJSON());

  res.json({
    data,
    pagination: buildPagination({ page, limit, total }),
  });
});

/** GET /faculties/:id/students/:studentId */
const getStudent = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const student = getStudentOr404(faculty, req.params.studentId);

  res.json(student);
});

/**
 * POST /faculties/:id/students
 * Agrega UN estudiante embebido a la facultad.
 * También disponible como POST /courses/:id/students (alias del enunciado).
 */
const addStudent = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const studentData = validateStudentFields(req.body);

  ensureStudentIsUnique(faculty, studentData);

  faculty.students.push(studentData);
  await faculty.save();

  const created = faculty.students[faculty.students.length - 1];

  res.status(201).json({
    message: "Estudiante agregado a la facultad.",
    facultyId: faculty.id,
    student: created.toJSON(),
  });
});

/** PUT /faculties/:id/students/:studentId */
const updateStudent = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const student = getStudentOr404(faculty, req.params.studentId);
  const studentData = validateStudentFields(req.body);

  ensureStudentIsUnique(faculty, studentData, student._id);

  student.name = studentData.name;
  student.document = studentData.document;
  student.email = studentData.email;
  student.semester = studentData.semester;

  await faculty.save();

  res.json(student);
});

/** DELETE /faculties/:id/students/:studentId */
const deleteStudent = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const student = getStudentOr404(faculty, req.params.studentId);

  student.deleteOne();
  await faculty.save();

  res.status(204).send();
});

module.exports = {
  listStudents,
  getStudent,
  addStudent,
  updateStudent,
  deleteStudent,
};
