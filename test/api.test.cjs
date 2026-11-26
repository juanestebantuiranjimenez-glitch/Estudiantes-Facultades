const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongod;
let server;
let baseUrl;

let facultyId;
let studentId;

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

  const app = require("../src/app.cjs");
  const { connectDB } = require("../src/db.cjs");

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

test("POST /faculties limpia espacios y acepta tildes y ñ", async () => {
  const response = await api("POST", "/faculties", {
    name: "  Facultad   de   Ingeniería  ",
    code: " ing ",
    dean: "  María   José   Peña ",
    students: [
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
  assert.equal(response.body.students[0].name, "Andrés Ñúñez");
  assert.equal(response.body.students[0].email, "andres@example.com");
  assert.equal(response.body.students[0].semester, 5);

  facultyId = response.body.id;
  studentId = response.body.students[0].id;
});

test("GET /faculties pagina con page y limit", async () => {
  await api("POST", "/faculties", {
    name: "Facultad de Ciencias de la Educación",
    code: "EDU",
    dean: "José Ángel Muñoz",
  });

  await api("POST", "/faculties", {
    name: "Facultad de Ciencias de la Salud",
    code: "SAL",
    dean: "Camila Ospina",
  });

  const firstPage = await api("GET", "/faculties?page=1&limit=2");

  assert.equal(firstPage.status, 200);
  assert.equal(firstPage.body.data.length, 2);
  assert.equal(firstPage.body.pagination.page, 1);
  assert.equal(firstPage.body.pagination.limit, 2);
  assert.equal(firstPage.body.pagination.total, 3);
  assert.equal(firstPage.body.pagination.totalPages, 2);
  assert.equal(firstPage.body.pagination.hasNextPage, true);
  assert.equal(firstPage.body.pagination.hasPrevPage, false);

  const secondPage = await api("GET", "/faculties?page=2&limit=2");

  assert.equal(secondPage.status, 200);
  assert.equal(secondPage.body.data.length, 1);
  assert.equal(secondPage.body.pagination.hasNextPage, false);
  assert.equal(secondPage.body.pagination.hasPrevPage, true);
});

test("GET /faculties rechaza una paginación inválida", async () => {
  const response = await api("GET", "/faculties?page=0");

  assert.equal(response.status, 400);
  assert.match(response.body.message, /page/);
});

test("POST /faculties rechaza textos vacíos, nombres con números y código repetido", async () => {
  const emptyName = await api("POST", "/faculties", {
    name: "   ",
    code: "VAC",
    dean: "Ana María Córdoba",
  });
  assert.equal(emptyName.status, 400);
  assert.ok(emptyName.body.errors.some((error) => error.includes("name")));

  const invalidName = await api("POST", "/faculties", {
    name: "Facultad 123",
    code: "NUM",
    dean: "Ana María Córdoba",
  });
  assert.equal(invalidName.status, 400);
  assert.ok(invalidName.body.errors.some((error) => error.includes("name")));

  const repeatedCode = await api("POST", "/faculties", {
    name: "Otra Facultad",
    code: "ing",
    dean: "Otro Decano",
  });
  assert.equal(repeatedCode.status, 400);
  assert.match(repeatedCode.body.message, /ING/);
});

test("POST /faculties/:id/students agrega un estudiante embebido", async () => {
  const response = await api("POST", `/faculties/${facultyId}/students`, {
    name: "  Carlos   Andrés   Pérez ",
    document: "10000009",
    email: " Carlos.Perez@Example.com ",
    semester: 4,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.facultyId, facultyId);
  assert.equal(response.body.student.name, "Carlos Andrés Pérez");
  assert.equal(response.body.student.email, "carlos.perez@example.com");
  assert.equal(response.body.student.document, "10000009");
  assert.ok(response.body.student.id);
});

test("POST /courses/:id/students funciona como alias", async () => {
  const response = await api("POST", `/courses/${facultyId}/students`, {
    name: "  Laura   Sofía   Ñustes ",
    document: "10000010",
    email: "laura.nustes@example.com",
    semester: 2,
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.student.name, "Laura Sofía Ñustes");
});

test("POST /faculties/:id/students rechaza correo repetido y semestre fuera de rango", async () => {
  const repeatedEmail = await api("POST", `/faculties/${facultyId}/students`, {
    name: "Otra Persona",
    document: "10000011",
    email: "ANDRES@EXAMPLE.COM",
    semester: 3,
  });
  assert.equal(repeatedEmail.status, 400);
  assert.match(repeatedEmail.body.message, /correo/);

  const invalidSemester = await api("POST", `/faculties/${facultyId}/students`, {
    name: "Persona Nueva",
    document: "10000012",
    email: "persona.nueva@example.com",
    semester: 13,
  });
  assert.equal(invalidSemester.status, 400);
  assert.ok(
    invalidSemester.body.errors.some((error) => error.includes("semester")),
  );

  const invalidName = await api("POST", `/faculties/${facultyId}/students`, {
    name: "Persona 123",
    document: "10000013",
    email: "persona.123@example.com",
    semester: 3,
  });
  assert.equal(invalidName.status, 400);
});

test("GET /faculties/:id/students pagina los estudiantes embebidos", async () => {
  const response = await api("GET", `/faculties/${facultyId}/students?page=1&limit=2`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.length, 2);
  assert.equal(response.body.pagination.total, 3);
  assert.equal(response.body.pagination.totalPages, 2);
  assert.equal(response.body.pagination.hasNextPage, true);
});

test("GET y PUT /faculties/:id/students/:studentId consultan y actualizan", async () => {
  const found = await api("GET", `/faculties/${facultyId}/students/${studentId}`);
  assert.equal(found.status, 200);
  assert.equal(found.body.id, studentId);

  const updated = await api(
    "PUT",
    `/faculties/${facultyId}/students/${studentId}`,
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

test("DELETE /faculties/:id/students/:studentId elimina el estudiante", async () => {
  const deleted = await api(
    "DELETE",
    `/faculties/${facultyId}/students/${studentId}`,
  );
  assert.equal(deleted.status, 204);

  const found = await api("GET", `/faculties/${facultyId}/students/${studentId}`);
  assert.equal(found.status, 404);
});

test("PUT /faculties/:id actualiza la facultad y conserva sus estudiantes", async () => {
  const response = await api("PUT", `/faculties/${facultyId}`, {
    name: "  Facultad   de   Ingeniería   y   Tecnología ",
    code: " ing ",
    dean: "  María   José   Peña   Ruiz ",
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.name, "Facultad de Ingeniería y Tecnología");
  assert.equal(response.body.code, "ING");
  assert.equal(response.body.dean, "María José Peña Ruiz");
  assert.equal(response.body.students.length, 2);
});

test("DELETE /faculties/:id elimina la facultad", async () => {
  const deleted = await api("DELETE", `/faculties/${facultyId}`);
  assert.equal(deleted.status, 204);

  const found = await api("GET", `/faculties/${facultyId}`);
  assert.equal(found.status, 404);
});

test("GET /faculties/:id devuelve 404 si no existe", async () => {
  const response = await api("GET", "/faculties/507f1f77bcf86cd799439011");
  assert.equal(response.status, 404);
});

test("GET /faculties/:id devuelve 400 si el id no es válido", async () => {
  const response = await api("GET", "/faculties/no-es-un-id");
  assert.equal(response.status, 400);
});
