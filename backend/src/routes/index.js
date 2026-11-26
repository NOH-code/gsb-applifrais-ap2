// Le sommaire de l'API : tout est monté sous /api/v1 (voir app.js)
const router = require("express").Router();

router.use("/auth", require("./auth.routes"));
router.use("/fiches", require("./fiches.routes"));
router.use("/stats", require("./stats.routes"));
router.use("/referentiel", require("./referentiel.routes")); // ⚠ ajout (app debug)

module.exports = router;
