// Le cœur du modèle (guide 1.6) : une fiche = un document complet.
// Lignes et historique EMBARQUÉS ; visiteur et barème RÉFÉRENCÉS.
const mongoose = require("mongoose");
const bareme = require("../config/bareme");

const ligneForfaitSchema = new mongoose.Schema({
  codeType: { type: String, enum: ["KM", "EF", "NUI", "REP"], required: true },
  quantite: { type: Number, required: true, min: 0 },
}, { _id: false }); // jamais ciblée seule : pas besoin d'_id

const ligneHorsForfaitSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  libelle: { type: String, required: true, maxlength: 100 },
  montant: { type: Number, required: true, min: 0 },
  justificatif: { type: String }, // clé du reçu dans le stockage S3 (jamais l'image)
  // ⚠ Ajout (repris de l'app debug et du modèle GSB d'origine) : le comptable juge chaque frais
  // hors forfait. EA = en attente · VA = validé · RE = refusé (exclu du total remboursé).
  etat: { type: String, enum: ["EA", "VA", "RE"], default: "EA" },
}); // on garde l'_id : on cible une ligne précise (refus par le comptable)

const evenementSchema = new mongoose.Schema({
  etat: { type: String, enum: ["CR", "CL", "VA", "MP", "RB"], required: true },
  par: { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur" },
  date: { type: Date, default: Date.now },
}, { _id: false });

const ficheSchema = new mongoose.Schema({
  visiteur: { type: mongoose.Schema.Types.ObjectId, ref: "Visiteur", required: true },
  mois: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
  etat: { type: String, enum: ["CR", "CL", "VA", "MP", "RB"], default: "CR" },
  lignesForfait: [ligneForfaitSchema],
  lignesHorsForfait: [ligneHorsForfaitSchema],
  historiqueEtats: [evenementSchema],
  schemaVersion: { type: Number, default: 1 },
}, { timestamps: true, toJSON: { virtuals: true } });

// 1.7 — règle métier « une fiche par visiteur et par mois », gravée dans la base
ficheSchema.index({ visiteur: 1, mois: 1 }, { unique: true });
// 1.7 — performance : le comptable filtre souvent par état
ficheSchema.index({ etat: 1 });

// Total CALCULÉ à chaque lecture, jamais stocké : toujours juste par construction
ficheSchema.virtual("total").get(function () {
  const forfait = (this.lignesForfait || []).reduce(
    (s, l) => s + l.quantite * bareme.montant(l.codeType), 0);
  // ⚠ une ligne refusée (RE) n'est pas remboursée : elle sort du total
  const hors = (this.lignesHorsForfait || [])
    .filter((l) => l.etat !== "RE")
    .reduce((s, l) => s + l.montant, 0);
  return Math.round((forfait + hors) * 100) / 100;
});

module.exports = mongoose.model("Fiche", ficheSchema);
