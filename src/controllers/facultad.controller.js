const mongoose = require("mongoose");
const Facultad = require("../models/facultad.js");
const { ApiError } = require("../utils/errors.js");
const { asyncHandler } = require("../utils/asyncHandler.js");
const { parsePagination, buildPagination } = require("../utils/pagination.js");
const {
  validarCamposFacultad,
  validarArregloEstudiantes,
} = require("../utils/validation.js");

function asegurarIdValido(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "El id de la facultad no es válido.");
  }
}

async function asegurarCodigoDisponible(code, excludeId = null) {
  const filter = { code };
  if (excludeId) filter._id = { $ne: excludeId };

  const exists = await Facultad.exists(filter);

  if (exists) {
    throw new ApiError(400, `Ya existe una facultad con el código "${code}".`);
  }
}

async function buscarFacultadOr404(id) {
  asegurarIdValido(id);

  const facultad = await Facultad.findById(id);

  if (!facultad) {
    throw new ApiError(404, "Facultad no encontrada.");
  }

  return facultad;
}

/**
 * GET /facultades?page=1&limit=10
 * Listado paginado.
 */
const listarFacultades = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);

  const [data, total] = await Promise.all([
    Facultad.find().sort({ createdAt: 1, _id: 1 }).skip(skip).limit(limit),
    Facultad.countDocuments(),
  ]);

  res.json({
    data,
    pagination: buildPagination({ page, limit, total }),
  });
});

/** GET /facultades/:id */
const obtenerFacultad = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  res.json(facultad);
});

/** POST /facultades */
const crearFacultad = asyncHandler(async (req, res) => {
  const fields = validarCamposFacultad(req.body);
  const estudiantes = validarArregloEstudiantes(req.body.estudiantes);

  await asegurarCodigoDisponible(fields.code);

  const facultad = await Facultad.create({ ...fields, estudiantes });

  res.status(201).json(facultad);
});

/** PUT /facultades/:id */
const actualizarFacultad = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const fields = validarCamposFacultad(req.body);

  await asegurarCodigoDisponible(fields.code, facultad._id);

  facultad.name = fields.name;
  facultad.code = fields.code;
  facultad.dean = fields.dean;

  // Si se envía estudiantes, se reemplaza la lista completa.
  // Si se omite, se conservan los estudiantes actuales.
  if (req.body.estudiantes !== undefined) {
    facultad.estudiantes = validarArregloEstudiantes(req.body.estudiantes);
  }

  await facultad.save();

  res.json(facultad);
});

/** DELETE /facultades/:id */
const eliminarFacultad = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);

  await facultad.deleteOne();

  res.status(204).send();
});

module.exports = {
  listarFacultades,
  obtenerFacultad,
  crearFacultad,
  actualizarFacultad,
  eliminarFacultad,
  buscarFacultadOr404,
  asegurarIdValido,
};
