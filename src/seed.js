require("dotenv").config();

const Facultad = require("./models/facultad.js");
const { connectDB, disconnectDB } = require("./db.js");

const facultadesEjemplo = [
  {
    name: "Facultad de Ingeniería",
    code: "ING",
    dean: "María José Peña",
    estudiantes: [
      {
        name: "Andrés Ñúñez",
        document: "10000001",
        email: "andres.nunez@example.com",
        semester: 5,
      },
      {
        name: "Sofía Ramírez",
        document: "10000002",
        email: "sofia.ramirez@example.com",
        semester: 3,
      },
    ],
  },
  {
    name: "Facultad de Ciencias de la Educación",
    code: "EDU",
    dean: "José Ángel Muñoz",
    estudiantes: [
      {
        name: "Luisa Fernanda Gómez",
        document: "10000003",
        email: "luisa.gomez@example.com",
        semester: 7,
      },
    ],
  },
  {
    name: "Facultad de Ciencias de la Salud",
    code: "SAL",
    dean: "Camila Ospina",
    estudiantes: [
      {
        name: "Nicolás Peña",
        document: "10000004",
        email: "nicolas.pena@example.com",
        semester: 2,
      },
    ],
  },
  {
    name: "Facultad de Derecho",
    code: "DER",
    dean: "Juan Esteban Tuirán Jiménez",
    estudiantes: [
      {
        name: "Valentina Muñoz",
        document: "10000005",
        email: "valentina.munoz@example.com",
        semester: 9,
      },
    ],
  },
  {
    name: "Facultad de Artes",
    code: "ART",
    dean: "Ana María Córdoba",
    estudiantes: [],
  },
];

async function main() {
  const reset = process.argv.includes("--reset");

  await connectDB();

  const total = await Facultad.countDocuments();

  if (total > 0 && !reset) {
    console.log(`La base de datos ya tiene ${total} facultades.`);
    console.log("Si quieres borrarlas y volver a cargar los datos, ejecuta:");
    console.log("  npm run seed -- --reset");
    return;
  }

  if (reset) {
    await Facultad.deleteMany({});
    console.log("Colección de facultades vaciada.");
  }

  const creadas = await Facultad.insertMany(facultadesEjemplo);

  console.log(`Se cargaron ${creadas.length} facultades de ejemplo.`);
  console.log(`Estudiantes embebidos: ${creadas.reduce((sum, f) => sum + f.estudiantes.length, 0)}.`);
}

main()
  .catch((error) => {
    console.error("Error cargando los datos de ejemplo:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
