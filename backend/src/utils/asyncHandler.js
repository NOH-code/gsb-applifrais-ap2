// Évite d'écrire try/catch partout (guide 2.6) : si la promesse échoue,
// l'erreur part vers le gestionnaire central (middlewares/errorHandler.js).
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
