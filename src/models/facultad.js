const mongoose = require("mongoose");

function transform(doc, ret) {
  if (ret._id) {
    ret.id = ret._id.toString();
    delete ret._id;
  }

  delete ret.__v;

  // Los estudiantes son subdocumentos: también exponemos "id" y ocultamos "_id".
  if (Array.isArray(ret.estudiantes)) {
    ret.estudiantes = ret.estudiantes.map((estudiante) => {
      if (estudiante._id) {
        estudiante.id = estudiante._id.toString();
        delete estudiante._id;
      }
      delete estudiante.__v;
      return estudiante;
    });
  }

  return ret;
}

const estudianteSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre del estudiante es obligatorio."],
      trim: true,
    },
    document: {
      type: String,
      required: [true, "El documento del estudiante es obligatorio."],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "El correo del estudiante es obligatorio."],
      trim: true,
      lowercase: true,
    },
    semester: {
      type: Number,
      required: [true, "El semestre del estudiante es obligatorio."],
      min: [1, "El semestre debe ser mayor o igual a 1."],
      max: [12, "El semestre debe ser menor o igual a 12."],
    },
  },
  {
    versionKey: false,
    toJSON: { transform },
    toObject: { transform },
  },
);

const facultadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre de la facultad es obligatorio."],
      trim: true,
    },
    code: {
      type: String,
      required: [true, "El código de la facultad es obligatorio."],
      trim: true,
      uppercase: true,
      unique: true,
    },
    dean: {
      type: String,
      required: [true, "El nombre del decano es obligatorio."],
      trim: true,
    },
    // Relación 1:N: los estudiantes viven dentro de la facultad.
    estudiantes: {
      type: [estudianteSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { transform },
    toObject: { transform },
  },
);

// La colección se llama "facultades" (el plural automático sería "facultads").
module.exports = mongoose.model("Facultad", facultadSchema, "facultades");
