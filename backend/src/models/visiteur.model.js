// Un seul modèle pour tout le monde (guide 1.5) : le champ role discrimine.
const mongoose = require("mongoose");

const visiteurSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  prenom: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  motDePasseHash: { type: String, required: true }, // l'empreinte bcrypt, jamais le mot de passe
  role: { type: String, enum: ["visiteur", "comptable"], default: "visiteur" },
  ville: { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Visiteur", visiteurSchema);
