const { ApiError } = require("../utils/errors.cjs");

function notFound(req, res) {
  res.status(404).json({
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    const body = { message: err.message };
    if (err.details) body.errors = err.details;
    return res.status(err.status).json(body);
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "El JSON enviado no es válido. Revisa comas, llaves y comillas.",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Datos inválidos.",
      errors: Object.values(err.errors).map((item) => item.message),
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "campo";
    return res.status(400).json({
      message: `Ya existe un registro con el mismo valor en "${field}".`,
    });
  }

  console.error(err);

  return res.status(500).json({
    message: "Error interno del servidor.",
  });
}

module.exports = { notFound, errorHandler };
