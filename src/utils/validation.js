const { ApiError } = require("./errors.js");
const {
  cleanText,
  cleanCode,
  cleanEmail,
  cleanDocument,
  NAME_REGEX,
  CODE_REGEX,
  EMAIL_REGEX,
  DOCUMENT_REGEX,
} = require("./text.js");

function asegurarObjeto(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "El cuerpo de la petición debe ser un objeto JSON.");
  }
}

function lanzarSiHayErrores(errors) {
  if (errors.length > 0) {
    throw new ApiError(400, "Datos inválidos.", errors);
  }
}

function validarNombre(value, field, label, errors) {
  if (value === undefined || value === null) {
    errors.push(`${field} es obligatorio.`);
    return "";
  }

  if (typeof value !== "string") {
    errors.push(`${field} debe ser texto.`);
    return "";
  }

  const name = cleanText(value);

  if (!name) {
    errors.push(`${field} no puede estar vacío ni contener solo espacios.`);
  } else if (name.length < 3 || name.length > 80) {
    errors.push(`${field} debe tener entre 3 y 80 caracteres.`);
  } else if (!NAME_REGEX.test(name)) {
    errors.push(
      `${field} solo puede contener letras (tildes y ñ incluidas), espacios, punto, apóstrofo o guion.`,
    );
  }

  return name;
}

/**
 * Valida y limpia los campos de una facultad.
 * No consulta la base de datos: solo revisa forma y contenido.
 */
function validarCamposFacultad(body) {
  asegurarObjeto(body);

  const errors = [];
  const name = validarNombre(body.name, "name", "El nombre", errors);

  let code = "";
  if (body.code === undefined || body.code === null) {
    errors.push("code es obligatorio.");
  } else if (typeof body.code !== "string") {
    errors.push("code debe ser texto.");
  } else {
    code = cleanCode(body.code);
    if (!code) {
      errors.push("code no puede estar vacío ni contener solo espacios.");
    } else if (!CODE_REGEX.test(code)) {
      errors.push("code debe tener entre 2 y 10 caracteres: letras, números o guion.");
    }
  }

  const dean = validarNombre(body.dean, "dean", "El nombre del decano", errors);

  lanzarSiHayErrores(errors);

  return { name, code, dean };
}

/**
 * Valida y limpia un estudiante embebido.
 * index solo se usa para indicar la posición cuando se envía un arreglo.
 */
function validarCamposEstudiante(body, { index } = {}) {
  asegurarObjeto(body);

  const prefix = Number.isInteger(index) ? `estudiantes[${index}].` : "";
  const errors = [];

  const name = validarNombre(
    body.name,
    `${prefix}name`,
    "El nombre del estudiante",
    errors,
  );

  let document = "";
  if (body.document === undefined || body.document === null) {
    errors.push(`${prefix}document es obligatorio.`);
  } else if (typeof body.document !== "string" && typeof body.document !== "number") {
    errors.push(`${prefix}document debe ser texto o número.`);
  } else {
    document = cleanDocument(String(body.document));
    if (!document) {
      errors.push(`${prefix}document no puede estar vacío.`);
    } else if (!DOCUMENT_REGEX.test(document)) {
      errors.push(`${prefix}document debe tener entre 6 y 12 dígitos.`);
    }
  }

  let email = "";
  if (body.email === undefined || body.email === null) {
    errors.push(`${prefix}email es obligatorio.`);
  } else if (typeof body.email !== "string") {
    errors.push(`${prefix}email debe ser texto.`);
  } else {
    email = cleanEmail(body.email);
    if (!email) {
      errors.push(`${prefix}email no puede estar vacío.`);
    } else if (!EMAIL_REGEX.test(email)) {
      errors.push(`${prefix}email no tiene un formato válido.`);
    }
  }

  let semester;
  if (body.semester === undefined || body.semester === null || body.semester === "") {
    errors.push(`${prefix}semester es obligatorio.`);
  } else {
    semester = Number(body.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 12) {
      errors.push(`${prefix}semester debe ser un entero entre 1 y 12.`);
    }
  }

  lanzarSiHayErrores(errors);

  return { name, document, email, semester };
}

/**
 * Valida una lista completa de estudiantes y revisa que no haya
 * documentos ni correos repetidos dentro de la misma facultad.
 */
function validarArregloEstudiantes(estudiantes) {
  if (estudiantes === undefined || estudiantes === null) return [];
  if (!Array.isArray(estudiantes)) {
    throw new ApiError(400, "estudiantes debe ser un arreglo.");
  }

  const cleaned = estudiantes.map((estudiante, index) =>
    validarCamposEstudiante(estudiante, { index }),
  );

  const errors = [];
  const documents = new Map();
  const emails = new Map();

  cleaned.forEach((estudiante, index) => {
    if (documents.has(estudiante.document)) {
      errors.push(
        `estudiantes[${index}].document está repetido (${estudiante.document}) dentro de la facultad.`,
      );
    } else {
      documents.set(estudiante.document, index);
    }

    if (emails.has(estudiante.email)) {
      errors.push(
        `estudiantes[${index}].email está repetido (${estudiante.email}) dentro de la facultad.`,
      );
    } else {
      emails.set(estudiante.email, index);
    }
  });

  lanzarSiHayErrores(errors);

  return cleaned;
}

module.exports = {
  validarCamposFacultad,
  validarCamposEstudiante,
  validarArregloEstudiantes,
};
