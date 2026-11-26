const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongod;
let server;
let baseUrl;

let facultadId;
let estudianteId;

async function api(method, path, body) {
  const options = { method, headers: {} };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${path}`, options);
  const text = await response.text();

  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  return { status: response.status, body: parsed };
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  process.env.MONGODB_DB = "test_facultades";

  const app = require("../src/app.js");
  const { connectDB } = require("../src/db.js");

  await connectDB(process.env.MONGODB_URI, process.env.MONGODB_DB);
  await mongoose.connection.db.dropDatabase();

  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  await mongod.stop();
});

test("POST /facultades limpia espacios y acepta tildes y ñ", async () => {
  const response = await api("POST", "/facultades", {
    name: "  Facultad   de   Ingeniería  ",
    code: " ing ",
    dean: "  María   José   Peña ",
    estudiantes: [
      {
        name: "  Andrés   Ñúñez ",
        document: " 10000001 ",
        email: " Andres@Example.com ",
        semester: "5",
      },
    ],
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.name, "Facultad de Ingeniería");
  assert.equal(response.body.code, "ING");
  assert.equal(response.body.dean, "María José Peña");
  assert.ok(response.body.id);
  assert.equal(response.body.estudiantes[0].name, "Andrés Ñúñez");
  assert.equal(response.body.estudiantes[0].email, "andres@example.com");
  assert.equal(response.body.estudiantes[0].semester, 5);

  facultadId = response.body.id;
  estudianteId = response.body.estudiantes[0].id;
});

test("GET /facultades pagina con page y limit", async () => {
  await api("POST", "/facultades", {
    name: "Facultad de Ciencias de la Educación",
    code: "EDU",
    dean: "José Ángel Muñoz",
  });

  await api("POST", "/facultades", {
    name: "Facultad de Ciencias de la Salud",
    code: "SAL",
    dean: "Camila Ospina",
  });

  const firstPage = await api("GET", "/facultades?page=1&limit=2");

  assert.equal(firstPage.status, 200);
  assert.equal(firstPage.body.data.length, 2);
  assert.equal(firstPage.body.pagination.page, 1);
  assert.equal(firstPage.body.pagination.limit, 2);
  assert.equal(firstPage.body.pagination.total, 3);
  assert.equal(firstPage.body.pagination.totalPages, 2);
  assert.equal(firstPage.body.pagination.hasNextPage, true);
  assert.equal(firstPage.body.pagination.hasPrevPage, false);

  const secondPage = await api("GET", "/facultades?page=2&limit=2");

  assert.equal(secondPage.status, 200);
  assert.equal(secondPage.body.data.length, 1);
  assert.equal(secondPage.body.pagination.hasNextPage, false);
  assert.equal(secondPage.body.pagination.hasPrevPage, true);
});

test("GET /facultades rechaza una paginación inválida", async () => {
  const response = await api("GET", "/facultades?page=0");

  assert.equal(response.status, 400);
  assert.match(response.body.message, /page/);
});

test("POST /facultades rechaza textos vacíos, nombres con números y código repetido", async () => {
  const emptyName = await api("POST", "/facultades", {
    name: "   ",
    code: "VAC",
    dean: "Ana María Córdoba",
  });
  assert.equal(emptyName.status, 400);
  assert.ok(emptyName.body.errors.some((error) => error.includes("name")));

  const invalidName = await api("POST", "/facultades", {
    name: "Facultad 123",
    code: "NUM",
    dean: "Ana María Córdoba",
  });
  assert.equal(invalidName.status, 400);
  assert.ok(invalidName.body.errors.some((error) => error.includes("name")));

  const repeatedCode = await api("POST", "/facultades", {
    name: "Otra Facultad",
    code: "ing",
    dean: "Otro Decano",
  });
  assert.equal(repeatedCode.status, 400);
  assert.match(repeatedCode.body.message, /ING/);
});

test("POST /facultades/:id/estudiantes agrega un estudiante embebido", async () => {
  const response = await api("POST", `/facultades/${facultadId}/estudiantes`, {
    name: "  Carlos   Andrés   Pérez ",
    document: "10000009",
    email: " Carlos.Perez@Example.com ",
    semester: 4,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.facultadId, facultadId);
  assert.equal(response.body.estudiante.name, "Carlos Andrés Pérez");
  assert.equal(response.body.estudiante.email, "carlos.perez@example.com");
  assert.equal(response.body.estudiante.document, "10000009");
  assert.ok(response.body.estudiante.id);
});

test("POST /courses/:id/estudiantes funciona como alias", async () => {
  const response = await api("POST", `/courses/${facultadId}/estudiantes`, {
    name: "  Laura   Sofía   Ñustes ",
    document: "10000010",
    email: "laura.nustes@example.com",
    semester: 2,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.estudiante.name, "Laura Sofía Ñustes");
});

test("POST /courses/:id/students se conserva por compatibilidad", async () => {
  const response = await api("POST", `/courses/${facultadId}/students`, {
    name: "Diego Alejandro Ñáñez",
    document: "10000014",
    email: "diego.nanez@example.com",
    semester: 1,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.estudiante.name, "Diego Alejandro Ñáñez");

  const deleted = await api(
    "DELETE",
    `/facultades/${facultadId}/estudiantes/${response.body.estudiante.id}`,
  );
  assert.equal(deleted.status, 204);
});

test("POST /facultades/:id/estudiantes rechaza correo repetido y semestre fuera de rango", async () => {
  const repeatedEmail = await api("POST", `/facultades/${facultadId}/estudiantes`, {
    name: "Otra Persona",
    document: "10000011",
    email: "ANDRES@EXAMPLE.COM",
    semester: 3,
  });
  assert.equal(repeatedEmail.status, 400);
  assert.match(repeatedEmail.body.message, /correo/);

  const invalidSemester = await api("POST", `/facultades/${facultadId}/estudiantes`, {
    name: "Persona Nueva",
    document: "10000012",
    email: "persona.nueva@example.com",
    semester: 13,
  });
  assert.equal(invalidSemester.status, 400);
  assert.ok(
    invalidSemester.body.errors.some((error) => error.includes("semester")),
  );

  const invalidName = await api("POST", `/facultades/${facultadId}/estudiantes`, {
    name: "Persona 123",
    document: "10000013",
    email: "persona.123@example.com",
    semester: 3,
  });
  assert.equal(invalidName.status, 400);
});

test("GET /facultades/:id/estudiantes pagina los estudiantes embebidos", async () => {
  const response = await api("GET", `/facultades/${facultadId}/estudiantes?page=1&limit=2`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 2);
  assert.equal(response.body.pagination.total, 3);
  assert.equal(response.body.pagination.totalPages, 2);
  assert.equal(response.body.pagination.hasNextPage, true);
});

test("GET y PUT /facultades/:id/estudiantes/:estudianteId consultan y actualizan", async () => {
  const found = await api("GET", `/facultades/${facultadId}/estudiantes/${estudianteId}`);
  assert.equal(found.status, 200);
  assert.equal(found.body.id, estudianteId);

  const updated = await api(
    "PUT",
    `/facultades/${facultadId}/estudiantes/${estudianteId}`,
    {
      name: "  Andrés   Ñúñez   Actualizado ",
      document: "10000001",
      email: "andres.actualizado@example.com",
      semester: 6,
    },
  );

  assert.equal(updated.status, 200);
  assert.equal(updated.body.name, "Andrés Ñúñez Actualizado");
  assert.equal(updated.body.email, "andres.actualizado@example.com");
  assert.equal(updated.body.semester, 6);
});

test("DELETE /facultades/:id/estudiantes/:estudianteId elimina el estudiante", async () => {
  const deleted = await api(
    "DELETE",
    `/facultades/${facultadId}/estudiantes/${estudianteId}`,
  );
  assert.equal(deleted.status, 204);

  const found = await api("GET", `/facultades/${facultadId}/estudiantes/${estudianteId}`);
  assert.equal(found.status, 404);
});

test("PUT /facultades/:id actualiza la facultad y conserva sus estudiantes", async () => {
  const response = await api("PUT", `/facultades/${facultadId}`, {
    name: "  Facultad   de   Ingeniería   y   Tecnología ",
    code: " ing ",
    dean: "  María   José   Peña   Ruiz ",
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.name, "Facultad de Ingeniería y Tecnología");
  assert.equal(response.body.code, "ING");
  assert.equal(response.body.dean, "María José Peña Ruiz");
  assert.equal(response.body.estudiantes.length, 2);
});

test("DELETE /facultades/:id elimina la facultad", async () => {
  const deleted = await api("DELETE", `/facultades/${facultadId}`);
  assert.equal(deleted.status, 204);

  const found = await api("GET", `/facultades/${facultadId}`);
  assert.equal(found.status, 404);
});

test("GET /facultades/:id devuelve 404 si no existe", async () => {
  const response = await api("GET", "/facultades/507f1f77bcf86cd799439011");
  assert.equal(response.status, 404);
});

test("GET /facultades/:id devuelve 400 si el id no es válido", async () => {
  const response = await api("GET", "/facultades/no-es-un-id");
  assert.equal(response.status, 400);
});
