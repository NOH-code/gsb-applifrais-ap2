// Les routes des fiches (guide 4.5) : la politique d'accès se lit d'un coup d'œil.
const router = require("express").Router();
const ctrl = require("../controllers/fiches.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");

router.use(requireAuth); // tout exige un compte

router.get("/", ctrl.lister);
router.post("/", requireRole("visiteur"), ctrl.creer);
router.get("/:id", ctrl.lire);
router.put("/:id/forfait", requireRole("visiteur"), ctrl.majForfait);
router.post("/:id/lignes", requireRole("visiteur"), ctrl.ajouterLigne);
router.put("/:id/cloturer", requireRole("visiteur"), ctrl.cloturer);
router.put("/:id/valider", requireRole("comptable"), ctrl.valider); // ← réservé

module.exports = router;
