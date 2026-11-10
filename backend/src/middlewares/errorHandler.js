// Le gestionnaire d'erreurs central (guide 2.7) : un seul endroit traduit
// toutes les erreurs en JSON propre. Branché EN DERNIER dans app.js.
const { ZodError } = require("zod");
const mongoose = require("mongoose");
const multer = require("multer");

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  // 400 — entrée refusée par Zod, avec le détail des champs
  if (err instanceof ZodError)
    return res.status(400).json({
      error: "Données invalides",
      champs: err.issues.map((e) => ({ champ: e.path.join("."), message: e.message })),
    });

  // 409 — violation d'un index unique (une 2ᵉ fiche pour le même mois)
  if (err.code === 11000)
    return res.status(409).json({ error: "Doublon : une fiche existe déjà pour ce mois" });

  // ⚠ Ajouts (non présents dans le guide) : erreurs Mongoose et upload → 400 au lieu de 500
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError)
    return res.status(400).json({ error: "Données invalides : " + err.message });
  if (err instanceof multer.MulterError)
    return res.status(400).json({ error: "Fichier refusé : " + err.message });

  // AppError → son code ; le reste → 500 (sans détail technique pour le client)
  const code = err.statusCode || 500;
  if (code === 500) console.error(err);
  res.status(code).json({ error: code === 500 ? "Erreur serveur" : err.message });
};
