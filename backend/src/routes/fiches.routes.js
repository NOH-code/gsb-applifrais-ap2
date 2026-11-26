// Les routes des fiches (guide 4.5) : la politique d'accès se lit d'un coup d'œil.
const router = require("express").Router();
const multer = require("multer");
const ctrl = require("../controllers/fiches.controller");
const ocr = require("../controllers/ocr.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");
const AppError = require("../utils/AppError");

// ⚠ Réglage multer non détaillé par le guide : l'image reste en mémoire (req.file.buffer),
// 5 Mo maximum, et seulement des images (on ne laisse pas passer n'importe quel fichier).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
      ? cb(null, true)
      : cb(new AppError("Format refusé : JPEG, PNG ou WebP uniquement", 400)),
});

router.use(requireAuth); // tout exige un compte

router.get("/", ctrl.lister);
router.post("/", requireRole("visiteur"), ctrl.creer);
router.get("/:id", ctrl.lire);
router.put("/:id/forfait", requireRole("visiteur"), ctrl.majForfait);
router.post("/:id/lignes", requireRole("visiteur"), ctrl.ajouterLigne);
router.put("/:id/cloturer", requireRole("visiteur"), ctrl.cloturer);
router.put("/:id/valider", requireRole("comptable"), ctrl.valider); // ← réservé
// ⚠ Ajout (app debug) : le comptable refuse ou rétablit un frais hors forfait
router.put("/:id/lignes/:ligneId/etat", requireRole("comptable"), ctrl.changerEtatLigne);

// chapitre 7 — OCR et reçus
router.post("/:id/analyse", requireRole("visiteur"), upload.single("recu"), ocr.analyser);
router.get("/:id/justificatif", ocr.justificatif); // propriétaire OU comptable (vérifié dans le contrôleur)

module.exports = router;
