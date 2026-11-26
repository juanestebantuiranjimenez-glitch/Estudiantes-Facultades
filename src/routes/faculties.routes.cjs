const express = require("express");
const {
  listFaculties,
  getFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty,
} = require("../controllers/faculty.controller.cjs");
const {
  listStudents,
  getStudent,
  addStudent,
  updateStudent,
  deleteStudent,
} = require("../controllers/student.controller.cjs");

const router = express.Router();

// CRUD de facultades
router.get("/", listFaculties);
router.post("/", createFaculty);
router.get("/:id", getFaculty);
router.put("/:id", updateFaculty);
router.delete("/:id", deleteFaculty);

// CRUD de estudiantes embebidos
router.get("/:id/students", listStudents);
router.post("/:id/students", addStudent);
router.get("/:id/students/:studentId", getStudent);
router.put("/:id/students/:studentId", updateStudent);
router.delete("/:id/students/:studentId", deleteStudent);

module.exports = router;
