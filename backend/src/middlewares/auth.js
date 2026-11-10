// Les deux filtres de sécurité de la chaîne de middleware (guide 3.6 et 4.4).
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

// Connecté ? — vérifie la SIGNATURE du jeton (401 sinon)
function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return next(new AppError("Authentification requise", 401));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET); // vérifie la signature
    req.user = { id: payload.sub, role: payload.role }; // on « sait » qui appelle
    next(); // → maillon suivant
  } catch {
    next(new AppError("Jeton invalide ou expiré", 401));
  }
}

// ⚠ Non écrit dans le guide (seulement utilisé au 4.4) :
// A le droit ? — vérifie le RÔLE (403 sinon). À placer APRÈS requireAuth.
// 401 = « je ne sais pas qui tu es » ; 403 = « je sais qui tu es, mais non ».
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError("Authentification requise", 401));
    if (!roles.includes(req.user.role))
      return next(new AppError("Accès refusé : action réservée au rôle " + roles.join(" / "), 403));
    next();
  };
}

module.exports = { requireAuth, requireRole };
