// Routes d'authentification (guide 3.8) — montées sous /api/v1/auth
const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const ctrl = require("../controllers/auth.controller");
const { requireAuth } = require("../middlewares/auth");

// 5 essais ratés / 15 min, puis 429 (guide 3.4).
// skipSuccessfulRequests : on ne compte que les ÉCHECS → on vise l'attaquant, pas l'étourdi.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: { error: "Trop de tentatives, réessaie dans 15 minutes" },
});

router.post("/login", limiteLogin, ctrl.login); // public, mais ralenti
router.get("/me", requireAuth, ctrl.moi); // besoin d'un jeton valide

module.exports = router;
