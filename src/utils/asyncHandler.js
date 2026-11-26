/**
 * Envuelve controladores async para que Express reciba los errores
 * y los mande al middleware de errores.
 */
function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = { asyncHandler };
