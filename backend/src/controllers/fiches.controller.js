// Le contrôleur des fiches (guide 4.2 et 4.4).
// Chaque écriture suit le même motif de défenses :
//   ① id valide (400) → ② la fiche existe (404) → ③ c'est bien la sienne (403) → ④ l'état le permet (409)
const mongoose = require("mongoose");
const Fiche = require("../models/fiche.model");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { moisSchema, ligneSchema, forfaitSchema } = require("../validators/schemas");

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Identifiant invalide", 400);
}

// Recharge le nom/prénom du visiteur avant de renvoyer la fiche au front.
// ⚠ Ajout : sans ça, l'écran Détail perdait le nom après une action (le guide renvoie la fiche brute).
const avecVisiteur = (fiche) => fiche.populate("visiteur", "nom prenom");

// GET /fiches — visiteur : SES fiches ; comptable : toutes
exports.lister = asyncHandler(async (req, res) => {
  const filtre = req.user.role === "comptable" ? {} : { visiteur: req.user.id };
  const fiches = await Fiche.find(filtre).populate("visiteur", "nom prenom").sort({ mois: -1 });
  res.json(fiches);
});

// GET /fiches/:id — contrôle de propriété (anti-IDOR)
exports.lire = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id).populate("visiteur", "nom prenom");
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (req.user.role !== "comptable" && String(fiche.visiteur._id) !== req.user.id)
    throw new AppError("Accès refusé", 403);
  res.json(fiche);
});

// POST /fiches — le visiteur crée SA fiche du mois
exports.creer = asyncHandler(async (req, res) => {
  const { mois } = moisSchema.parse(req.body);
  const fiche = await Fiche.create({
    visiteur: req.user.id, mois, etat: "CR",
    historiqueEtats: [{ etat: "CR", par: req.user.id }],
  });
  res.status(201).json(fiche);
});

// POST /fiches/:id/lignes — ajouter un frais hors forfait
exports.ajouterLigne = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const ligne = ligneSchema.parse(req.body);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409);
  fiche.lignesHorsForfait.push(ligne);
  await fiche.save();
  res.status(201).json(await avecVisiteur(fiche));
});

// ⚠ Code non fourni par le guide (route citée par la maquette écran 3, point 1).
// PUT /fiches/:id/forfait — remplace les quantités forfaitisées ; le total se recalcule (virtual).
// PUT et pas POST : idempotent, renvoyer 10 fois les mêmes quantités donne le même résultat.
exports.majForfait = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const { lignesForfait } = forfaitSchema.parse(req.body);
  const codes = lignesForfait.map((l) => l.codeType);
  if (new Set(codes).size !== codes.length)
    throw new AppError("Un même type de frais ne peut apparaître qu'une fois", 400);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409);
  fiche.lignesForfait = lignesForfait;
  await fiche.save();
  res.json(await avecVisiteur(fiche));
});

// PUT /fiches/:id/cloturer — le visiteur clôture SA fiche (CR → CL)
exports.cloturer = asyncHandler(async (req, res) => {
  assertId(req.params.id); // ① l'id a-t-il la bonne forme ?
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (String(fiche.visiteur) !== req.user.id) // ② est-ce bien SA fiche ?
    throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR") // ③ l'état permet-il l'action ?
    throw new AppError("Seule une fiche créée peut être clôturée", 409);
  fiche.etat = "CL";
  fiche.historiqueEtats.push({ etat: "CL", par: req.user.id }); // traçabilité : qui, quand
  await fiche.save();
  res.json(await avecVisiteur(fiche));
});

// ⚠ Code non fourni par le guide (seulement la route, 4.4).
// PUT /fiches/:id/valider — le comptable valide (CL → VA).
// Pas de contrôle de propriété : le comptable valide les fiches de TOUS les visiteurs ;
// c'est requireRole("comptable") dans la route qui fait barrière.
exports.valider = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  if (fiche.etat !== "CL")
    throw new AppError("Seule une fiche clôturée peut être validée", 409);
  fiche.etat = "VA";
  fiche.historiqueEtats.push({ etat: "VA", par: req.user.id });
  await fiche.save();
  res.json(await avecVisiteur(fiche));
});
