const { ApiError } = require("./errors.js");

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

function parsePositiveInteger(value, name) {
  if (value === undefined || value === null || value === "") return undefined;

  const number = Number(value);

  if (!Number.isInteger(number) || number < 1) {
    throw new ApiError(400, `El parámetro "${name}" debe ser un entero mayor o igual a 1.`);
  }

  return number;
}

/**
 * Lee page y limit de la query string.
 * Ejemplo: GET /facultades?page=2&limit=5
 */
function parsePagination(query = {}) {
  const page = parsePositiveInteger(query.page, "page") ?? DEFAULT_PAGE;
  let limit = parsePositiveInteger(query.limit, "limit") ?? DEFAULT_LIMIT;

  if (limit > MAX_LIMIT) limit = MAX_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function buildPagination({ page, limit, total }) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = { parsePagination, buildPagination };
