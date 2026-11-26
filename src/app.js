const express = require("express");
const { facultadesRouter } = require("./routes/index.js");
const { agregarEstudiante } = require("./controllers/estudiante.controller.js");
const { notFound, errorHandler } = require("./middleware/error.js");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Rutas principales: facultades con estudiantes embebidos.
app.use("/facultades", facultadesRouter);

// Alias en español y alias de compatibilidad con el enunciado original.
// Ambos hacen lo mismo que POST /facultades/:id/estudiantes.
app.post("/courses/:id/estudiantes", agregarEstudiante);
app.post("/courses/:id/students", agregarEstudiante);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
