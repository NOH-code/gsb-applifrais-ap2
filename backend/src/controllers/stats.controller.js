// Le tableau de bord du comptable (guide 5.2) : un pipeline d'agrégation.
const Fiche = require("../models/fiche.model");
const asyncHandler = require("../utils/asyncHandler");

// GET /stats/par-type — total remboursé par type de frais forfaitisé
exports.parType = asyncHandler(async (req, res) => {
  const data = await Fiche.aggregate([
    { $match: { etat: { $in: ["VA", "MP", "RB"] } } }, // ① WHERE : fiches validées et au-delà
    { $unwind: "$lignesForfait" }, // ② « déplier » : 1 ligne → 1 document
    { $lookup: { // ③ JOIN avec le barème
      from: "typesFrais", localField: "lignesForfait.codeType",
      foreignField: "code", as: "type",
    } },
    { $unwind: "$type" },
    { $group: { // ④ GROUP BY libellé, somme quantité × montant
      _id: "$type.libelle",
      total: { $sum: { $multiply: ["$lignesForfait.quantite", "$type.montant"] } },
    } },
    { $sort: { total: -1 } }, // ⑤ du plus gros au plus petit
  ]);
  res.json(data);
});
