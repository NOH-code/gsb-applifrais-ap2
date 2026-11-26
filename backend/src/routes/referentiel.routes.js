// ⚠ Route hors guide, reprise de l'app debug (GET /fiches/referentiel).
// GET /api/v1/referentiel — le barème ACTIF (KM, EF, NUI, REP) pour que le front affiche
// les tarifs et le détail du calcul. Lecture seule, réservée aux comptes connectés.
// Le front n'invente aucun tarif : il lit la même source que le virtual « total » (typesFrais).
const router = require("express").Router();
const TypeFrais = require("../models/typeFrais.model");
const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middlewares/auth");

router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const types = await TypeFrais.find({ actif: true })
    .select("code libelle montant unite -_id") // seulement ce dont l'écran a besoin
    .sort({ code: 1 })
    .lean();
  res.json(types);
}));

module.exports = router;
