// Statistiques (guide 5.2) — réservées au comptable
const router = require("express").Router();
const ctrl = require("../controllers/stats.controller");
const { requireAuth, requireRole } = require("../middlewares/auth");

router.use(requireAuth, requireRole("comptable"));
router.get("/par-type", ctrl.parType);

module.exports = router;
