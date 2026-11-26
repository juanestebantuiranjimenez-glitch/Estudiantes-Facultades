const mongoose = require("mongoose");
const Faculty = require("../models/faculty.cjs");
const { ApiError } = require("../utils/errors.cjs");
const { asyncHandler } = require("../utils/asyncHandler.cjs");
const { parsePagination, buildPagination } = require("../utils/pagination.cjs");
const {
  validateFacultyFields,
  validateStudentsArray,
} = require("../utils/validation.cjs");

function ensureValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "El id de la facultad no es válido.");
  }
}

async function ensureCodeAvailable(code, excludeId = null) {
  const filter = { code };
  if (excludeId) filter._id = { $ne: excludeId };

  const exists = await Faculty.exists(filter);

  if (exists) {
    throw new ApiError(400, `Ya existe una facultad con el código "${code}".`);
  }
}

async function findFacultyOr404(id) {
  ensureValidId(id);

  const faculty = await Faculty.findById(id);

  if (!faculty) {
    throw new ApiError(404, "Facultad no encontrada.");
  }

  return faculty;
}

/**
 * GET /faculties?page=1&limit=10
 * Listado paginado.
 */
const listFaculties = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);

  const [data, total] = await Promise.all([
    Faculty.find().sort({ createdAt: 1, _id: 1 }).skip(skip).limit(limit),
    Faculty.countDocuments(),
  ]);

  res.json({
    data,
    pagination: buildPagination({ page, limit, total }),
  });
});

/** GET /faculties/:id */
const getFaculty = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  res.json(faculty);
});

/** POST /faculties */
const createFaculty = asyncHandler(async (req, res) => {
  const fields = validateFacultyFields(req.body);
  const students = validateStudentsArray(req.body.students);

  await ensureCodeAvailable(fields.code);

  const faculty = await Faculty.create({ ...fields, students });

  res.status(201).json(faculty);
});

/** PUT /faculties/:id */
const updateFaculty = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);
  const fields = validateFacultyFields(req.body);

  await ensureCodeAvailable(fields.code, faculty._id);

  faculty.name = fields.name;
  faculty.code = fields.code;
  faculty.dean = fields.dean;

  // Si se envía students, se reemplaza la lista completa.
  // Si se omite, se conservan los estudiantes actuales.
  if (req.body.students !== undefined) {
    faculty.students = validateStudentsArray(req.body.students);
  }

  await faculty.save();

  res.json(faculty);
});

/** DELETE /faculties/:id */
const deleteFaculty = asyncHandler(async (req, res) => {
  const faculty = await findFacultyOr404(req.params.id);

  await faculty.deleteOne();

  res.status(204).send();
});

module.exports = {
  listFaculties,
  getFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  findFacultyOr404,
  ensureValidId,
};
