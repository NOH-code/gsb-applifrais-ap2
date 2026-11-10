// Une erreur qui porte son code HTTP (guide 2.6) :
// throw new AppError("Fiche introuvable", 404)
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
