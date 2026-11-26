# API de Estudiantes y Facultades

API REST hecha con **Node.js, Express y MongoDB (Mongoose)** para manejar una relación **1:N** entre facultades y estudiantes. Los estudiantes quedan **embebidos** dentro de la facultad, es decir, no tienen una colección aparte.

- Repositorio: <https://github.com/juanestebantuiranjimenez-glitch/Estudiantes-Facultades>
- Listado paginado con `page` y `limit`.
- CRUD completo de facultades y de estudiantes embebidos.
- Validaciones, limpieza de espacios (`trim`), tildes y `ñ` soportadas.

---

## 1. Modelo de datos (1:N)

Cada documento de la colección `facultades` contiene un arreglo `estudiantes`:

```json
{
  "id": "6b081209880b1dd52886c307",
  "name": "Facultad de Ingeniería",
  "code": "ING",
  "dean": "María José Peña",
  "estudiantes": [
    {
      "id": "6b081209880b1dd52886c308",
      "name": "Andrés Ñúñez",
      "document": "10000001",
      "email": "andres.nunez@example.com",
      "semester": 5
    }
  ],
  "createdAt": "2026-11-26T11:03:37.148Z",
  "updatedAt": "2026-11-26T11:03:37.148Z"
}
```

La API muestra `id` y nunca muestra `_id` ni `__v`.

| Campo | Tipo | Regla |
| --- | --- | --- |
| `name` | texto | Obligatorio, 3 a 80 caracteres, letras con tildes y `ñ` |
| `code` | texto | Obligatorio, 2 a 10 caracteres, único entre facultades |
| `dean` | texto | Obligatorio, 3 a 80 caracteres, letras con tildes y `ñ` |
| `estudiantes` | arreglo | Opcional al crear; por defecto `[]` |
| `estudiantes[].name` | texto | Obligatorio, 3 a 80 caracteres, letras con tildes y `ñ` |
| `estudiantes[].document` | texto | Obligatorio, entre 6 y 12 dígitos, único dentro de la facultad |
| `estudiantes[].email` | texto | Obligatorio, formato de correo, único dentro de la facultad |
| `estudiantes[].semester` | entero | Obligatorio, entre 1 y 12 |

---

## 2. Validaciones y limpieza de datos

Se aplican **3 validaciones** principales:

1. **Campos obligatorios y nombres válidos:** ningún texto puede quedar vacío después del `trim`. Los nombres solo aceptan letras (incluidas tildes y `ñ`), espacios, punto, apóstrofo y guion. Por eso `"  María   José   Peña "` se guarda como `"María José Peña"` y `"Facultad 123"` se rechaza.
2. **Formatos y rangos:** `code` debe tener entre 2 y 10 caracteres (letras, números o guion); `email` debe tener formato de correo; `document` debe tener entre 6 y 12 dígitos; `semester` debe ser un entero entre 1 y 12.
3. **Sin duplicados:** el `code` de la facultad es único en toda la colección; dentro de una misma facultad no se puede repetir el `document` ni el `email` de un estudiante.

Además, **todos los textos pasan por `trim`** (se eliminan espacios del inicio y del final) y los espacios internos repetidos se convierten en uno solo. Se normaliza Unicode, así que las **tildes y la `ñ` se conservan** correctamente.

Si algo no cumple, la API responde `400` con un mensaje y una lista de errores:

```json
{
  "message": "Datos inválidos.",
  "errors": [
    "name no puede estar vacío ni contener solo espacios."
  ]
}
```

---

## 3. Cómo correr el programa

### Requisitos

- Node.js 18 o superior
- npm
- MongoDB 7 (con Docker o instalado localmente)
- Puertos libres: `3000` (API) y `27017` (MongoDB)

### Paso 1: clonar e instalar

```bash
git clone https://github.com/juanestebantuiranjimenez-glitch/Estudiantes-Facultades.git
cd Estudiantes-Facultades
npm install
```

### Paso 2: encender MongoDB

Con Docker:

```bash
docker run --detach --name ucp-mongo --publish 127.0.0.1:27017:27017 --volume ucp-mongo-data:/data/db mongo:7
```

Si el contenedor ya existe, solo hay que prenderlo:

```bash
docker start ucp-mongo
```

También sirve un MongoDB instalado localmente que escuche en `127.0.0.1:27017`.

### Paso 3: configurar las variables de entorno

```bash
cp .env.example .env
```

El archivo `.env` debe quedar así:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=ucp_facultades
PORT=3000
```

### Paso 4: cargar datos de ejemplo (opcional)

```bash
npm run seed
```

Si quieres borrar lo que haya y volver a cargar los 5 registros de ejemplo:

```bash
npm run seed -- --reset
```

### Paso 5: iniciar la API

```bash
npm run dev
```

o en modo normal:

```bash
npm start
```

La API queda en <http://localhost:3000>. Para comprobar que está viva:

```bash
curl -i http://localhost:3000/health
```

### Pruebas automatizadas

```bash
npm test
```

Las pruebas usan `mongodb-memory-server`, que descarga un MongoDB temporal la primera vez. No hace falta tener MongoDB encendido para correrlas.

---

## 4. Endpoints

### Tabla resumen

| Método | Ruta | Descripción | Códigos |
| --- | --- | --- | --- |
| `GET` | `/health` | Verifica que la API esté viva | `200` |
| `GET` | `/facultades` | Lista facultades **paginadas** (`?page=1&limit=10`) | `200`, `400` |
| `GET` | `/facultades/:id` | Consulta una facultad con sus estudiantes | `200`, `400`, `404` |
| `POST` | `/facultades` | Crea una facultad (puede incluir estudiantes) | `201`, `400` |
| `PUT` | `/facultades/:id` | Actualiza una facultad y, si se envía, reemplaza sus estudiantes | `200`, `400`, `404` |
| `DELETE` | `/facultades/:id` | Elimina una facultad y sus estudiantes embebidos | `204`, `400`, `404` |
| `GET` | `/facultades/:id/estudiantes` | Lista **paginada** de estudiantes de una facultad | `200`, `400`, `404` |
| `GET` | `/facultades/:id/estudiantes/:estudianteId` | Consulta un estudiante embebido | `200`, `400`, `404` |
| `POST` | `/facultades/:id/estudiantes` | **Agrega 1 estudiante embebido** | `201`, `400`, `404` |
| `PUT` | `/facultades/:id/estudiantes/:estudianteId` | Actualiza un estudiante embebido | `200`, `400`, `404` |
| `DELETE` | `/facultades/:id/estudiantes/:estudianteId` | Elimina un estudiante embebido | `204`, `400`, `404` |
| `POST` | `/courses/:id/estudiantes` | Alias en español para agregar 1 estudiante embebido | `201`, `400`, `404` |
| `POST` | `/courses/:id/students` | Alias de compatibilidad con el enunciado original | `201`, `400`, `404` |

### Paginación

`GET /facultades` y `GET /facultades/:id/estudiantes` aceptan:

- `page`: número de página, por defecto `1`.
- `limit`: registros por página, por defecto `10`, máximo `100`.

La respuesta incluye los datos y la información de paginación:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 2,
    "total": 5,
    "totalPages": 3,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## 5. Comandos en curl

Los ejemplos son para Bash (en Windows se puede usar Git Bash). Para que las tildes y la `ñ` lleguen bien, el JSON se envía con `--data-binary @- <<'EOF'` en lugar de `-d '...'`. Se copia y pega todo el bloque, incluida la línea `EOF`.

### Crear una facultad con un estudiante embebido

```bash
curl -i -X POST http://localhost:3000/facultades \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{
  "name": "  Facultad   de   Ingeniería  ",
  "code": " ing ",
  "dean": "  María   José   Peña ",
  "estudiantes": [
    {
      "name": "  Andrés   Ñúñez ",
      "document": " 10000001 ",
      "email": " Andres@Example.com ",
      "semester": "5"
    }
  ]
}
EOF
```

Respuesta esperada: `201 Created`, con los textos ya limpios (`Facultad de Ingeniería`, `María José Peña`, `Andrés Ñúñez`) y el correo en minúsculas.

### Listar facultades con paginación

```bash
curl -i "http://localhost:3000/facultades?page=1&limit=2"
```

Segunda página:

```bash
curl -i "http://localhost:3000/facultades?page=2&limit=2"
```

### Consultar una facultad

Copia el `id` que devolvió el POST y guárdalo en una variable:

```bash
FACULTAD_ID='pega-aqui-el-id'
```

```bash
curl -i "http://localhost:3000/facultades/$FACULTAD_ID"
```

### Actualizar una facultad

```bash
curl -i -X PUT "http://localhost:3000/facultades/$FACULTAD_ID" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{
  "name": "Facultad de Ingeniería y Tecnología",
  "code": "ING",
  "dean": "María José Peña Ruiz"
}
EOF
```

Si se omite `estudiantes`, se conservan los estudiantes actuales. Si se envía `estudiantes`, se reemplaza toda la lista.

### Agregar 1 estudiante embebido (endpoint principal)

```bash
curl -i -X POST "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{
  "name": "  Carlos   Andrés   Pérez ",
  "document": "10000009",
  "email": " Carlos.Perez@Example.com ",
  "semester": 4
}
EOF
```

Respuesta esperada: `201 Created` con el estudiante creado y su `id`:

```json
{
  "message": "Estudiante agregado a la facultad.",
  "facultadId": "6b0812141cdd1e822e0faa48",
  "estudiante": {
    "name": "Carlos Andrés Pérez",
    "document": "10000009",
    "email": "carlos.perez@example.com",
    "semester": 4,
    "id": "6b08124a1cdd1e822e0faa4d"
  }
}
```

Alias en español (y también se conserva el alias original `POST /courses/:id/students`):

```bash
curl -i -X POST "http://localhost:3000/courses/$FACULTAD_ID/estudiantes" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{
  "name": "Laura Sofía Ñustes",
  "document": "10000010",
  "email": "laura.nustes@example.com",
  "semester": 2
}
EOF
```

### Listar los estudiantes de una facultad (paginado)

```bash
curl -i "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes?page=1&limit=2"
```

### Consultar un estudiante

Copia el `id` del estudiante:

```bash
ESTUDIANTE_ID='pega-aqui-el-id-del-estudiante'
```

```bash
curl -i "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes/$ESTUDIANTE_ID"
```

### Actualizar un estudiante

```bash
curl -i -X PUT "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes/$ESTUDIANTE_ID" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{
  "name": "Andrés Ñúñez Actualizado",
  "document": "10000001",
  "email": "andres.actualizado@example.com",
  "semester": 6
}
EOF
```

### Eliminar un estudiante

```bash
curl -i -X DELETE "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes/$ESTUDIANTE_ID"
```

### Eliminar una facultad

```bash
curl -i -X DELETE "http://localhost:3000/facultades/$FACULTAD_ID"
```

### Probar las validaciones

Nombre vacío (responde `400`):

```bash
curl -i -X POST http://localhost:3000/facultades \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"name":"   ","code":"VAC","dean":"Ana María Córdoba"}
EOF
```

Nombre con números (responde `400`):

```bash
curl -i -X POST http://localhost:3000/facultades \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"name":"Facultad 123","code":"NUM","dean":"Ana María Córdoba"}
EOF
```

Código repetido (responde `400`):

```bash
curl -i -X POST http://localhost:3000/facultades \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"name":"Otra Facultad","code":"ING","dean":"Otro Decano"}
EOF
```

Correo repetido dentro de la misma facultad (responde `400`):

```bash
curl -i -X POST "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"name":"Otra Persona","document":"10000011","email":"ANDRES@EXAMPLE.COM","semester":3}
EOF
```

Semestre fuera de rango (responde `400`):

```bash
curl -i -X POST "http://localhost:3000/facultades/$FACULTAD_ID/estudiantes" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'EOF'
{"name":"Persona Nueva","document":"10000012","email":"persona.nueva@example.com","semester":13}
EOF
```

### Ver los datos directamente en MongoDB

```bash
docker exec ucp-mongo mongosh ucp_facultades --quiet --eval 'db.facultades.find().toArray()'
```

---

## 6. Estructura del proyecto

```text
Estudiantes-Facultades/
├── src/
│   ├── app.js                      # Configuración de Express y rutas
│   ├── server.js                   # Arranque del servidor
│   ├── db.js                       # Conexión a MongoDB
│   ├── seed.js                     # Datos de ejemplo
│   ├── models/
│   │   └── facultad.js             # Facultad + estudiantes embebidos
│   ├── routes/
│   │   └── facultades.routes.js    # Rutas del CRUD
│   ├── controllers/
│   │   ├── facultad.controller.js
│   │   └── estudiante.controller.js
│   ├── middleware/
│   │   └── error.js                # Manejo centralizado de errores
│   └── utils/
│       ├── text.js                 # trim, tildes, ñ y expresiones regulares
│       ├── validation.js           # Las 3 validaciones
│       ├── pagination.js           # page / limit
│       ├── errors.js
│       └── asyncHandler.js
├── test/
│   └── api.test.js                 # 15 pruebas automatizadas
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 7. Notas

- Todos los archivos del proyecto usan la extensión `.js` y el sistema de módulos **CommonJS** (`require` / `module.exports`).
- El endpoint `POST /courses/:ID/estudiantes` es un alias de `POST /facultades/:ID/estudiantes`. También se conserva `POST /courses/:ID/students` por compatibilidad con el enunciado original.
- Los estudiantes se guardan dentro del documento de la facultad (relación 1:N con documentos embebidos).
- `PUT /facultades/:id` actualiza los datos de la facultad; si se envía `estudiantes`, reemplaza la lista completa.
- Para borrar todo y empezar de nuevo: `npm run seed -- --reset`.
