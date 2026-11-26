const express = require("express");
const { facultiesRouter } = require("./routes/index.cjs");
const { addStudent } = require("./controllers/student.controller.cjs");
const { notFound, errorHandler } = require("./middleware/error.cjs");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Rutas principales: facultades con estudiantes embebidos.
app.use("/faculties", facultiesRouter);

// Alias solicitado en el enunciado: POST /courses/:id/students.
// Hace exactamente lo mismo que POST /faculties/:id/students.
app.post("/courses/:id/students", addStudent);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
