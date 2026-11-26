const { ApiError } = require("../utils/errors.js");
const { asyncHandler } = require("../utils/asyncHandler.js");
const { parsePagination, buildPagination } = require("../utils/pagination.js");
const { validarCamposEstudiante } = require("../utils/validation.js");
const { buscarFacultadOr404, asegurarIdValido } = require("./facultad.controller.js");

function buscarEstudianteOr404(facultad, estudianteId) {
  asegurarIdValido(estudianteId);

  const estudiante = facultad.estudiantes.id(estudianteId);

  if (!estudiante) {
    throw new ApiError(404, "Estudiante no encontrado en esta facultad.");
  }

  return estudiante;
}

function asegurarEstudianteUnico(facultad, estudiante, excludeEstudianteId = null) {
  const excluded = excludeEstudianteId ? String(excludeEstudianteId) : null;

  const duplicatedEmail = facultad.estudiantes.some(
    (current) =>
      current.email === estudiante.email && String(current._id) !== excluded,
  );

  if (duplicatedEmail) {
    throw new ApiError(
      400,
      `Ya existe un estudiante con el correo "${estudiante.email}" en esta facultad.`,
    );
  }

  const duplicatedDocument = facultad.estudiantes.some(
    (current) =>
      current.document === estudiante.document && String(current._id) !== excluded,
  );

  if (duplicatedDocument) {
    throw new ApiError(
      400,
      `Ya existe un estudiante con el documento "${estudiante.document}" en esta facultad.`,
    );
  }
}

/** GET /facultades/:id/estudiantes?page=1&limit=10 */
const listarEstudiantes = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const { page, limit, skip } = parsePagination(req.query);

  const total = facultad.estudiantes.length;
  const data = facultad.estudiantes
    .slice(skip, skip + limit)
    .map((estudiante) => estudiante.toJSON());

  res.json({
    data,
    pagination: buildPagination({ page, limit, total }),
  });
});

/** GET /facultades/:id/estudiantes/:estudianteId */
const obtenerEstudiante = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const estudiante = buscarEstudianteOr404(facultad, req.params.estudianteId);

  res.json(estudiante);
});

/**
 * POST /facultades/:id/estudiantes
 * Agrega UN estudiante embebido a la facultad.
 * También disponible como POST /courses/:id/estudiantes (alias del enunciado).
 */
const agregarEstudiante = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const datosEstudiante = validarCamposEstudiante(req.body);

  asegurarEstudianteUnico(facultad, datosEstudiante);

  facultad.estudiantes.push(datosEstudiante);
  await facultad.save();

  const creado = facultad.estudiantes[facultad.estudiantes.length - 1];

  res.status(201).json({
    message: "Estudiante agregado a la facultad.",
    facultadId: facultad.id,
    estudiante: creado.toJSON(),
  });
});

/** PUT /facultades/:id/estudiantes/:estudianteId */
const actualizarEstudiante = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const estudiante = buscarEstudianteOr404(facultad, req.params.estudianteId);
  const datosEstudiante = validarCamposEstudiante(req.body);

  asegurarEstudianteUnico(facultad, datosEstudiante, estudiante._id);

  estudiante.name = datosEstudiante.name;
  estudiante.document = datosEstudiante.document;
  estudiante.email = datosEstudiante.email;
  estudiante.semester = datosEstudiante.semester;

  await facultad.save();

  res.json(estudiante);
});

/** DELETE /facultades/:id/estudiantes/:estudianteId */
const eliminarEstudiante = asyncHandler(async (req, res) => {
  const facultad = await buscarFacultadOr404(req.params.id);
  const estudiante = buscarEstudianteOr404(facultad, req.params.estudianteId);

  estudiante.deleteOne();
  await facultad.save();

  res.status(204).send();
});

module.exports = {
  listarEstudiantes,
  obtenerEstudiante,
  agregarEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
};
