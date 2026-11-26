require("dotenv").config();

const app = require("./app.cjs");
const { connectDB, disconnectDB } = require("./db.cjs");

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`API escuchando en http://localhost:${PORT}`);
    console.log(`MongoDB: ${process.env.MONGODB_URI || "mongodb://127.0.0.1:27017"}`);
    console.log(`Base de datos: ${process.env.MONGODB_DB || "ucp_facultades"}`);
  });

  async function shutdown(signal) {
    console.log(`\n${signal} recibido. Cerrando...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("No se pudo iniciar la API:", error.message);
  console.error("Revisa que MongoDB esté encendido y que MONGODB_URI sea correcto.");
  process.exit(1);
});
