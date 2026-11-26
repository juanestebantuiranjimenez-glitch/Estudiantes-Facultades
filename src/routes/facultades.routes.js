const express = require("express");
const {
  listarFacultades,
  obtenerFacultad,
  crearFacultad,
  actualizarFacultad,
  eliminarFacultad,
} = require("../controllers/facultad.controller.js");
const {
  listarEstudiantes,
  obtenerEstudiante,
  agregarEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
} = require("../controllers/estudiante.controller.js");

const router = express.Router();

// CRUD de facultades
router.get("/", listarFacultades);
router.post("/", crearFacultad);
router.get("/:id", obtenerFacultad);
router.put("/:id", actualizarFacultad);
router.delete("/:id", eliminarFacultad);

// CRUD de estudiantes embebidos
router.get("/:id/estudiantes", listarEstudiantes);
router.post("/:id/estudiantes", agregarEstudiante);
router.get("/:id/estudiantes/:estudianteId", obtenerEstudiante);
router.put("/:id/estudiantes/:estudianteId", actualizarEstudiante);
router.delete("/:id/estudiantes/:estudianteId", eliminarEstudiante);

module.exports = router;
