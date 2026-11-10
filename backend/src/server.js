// Le démarrage (guide 2.8) : d'abord la base, ensuite le serveur.
require("dotenv").config();
const app = require("./app");
const connectDB = require("./config/db");
const bareme = require("./config/bareme");

connectDB()
  .then(() => bareme.charger()) // ⚠ ajout : charge les tarifs de typesFrais (voir config/bareme.js)
  .then(() => app.listen(process.env.PORT || 3000,
    () => console.log("API prête")))
  .catch((err) => {
    console.error("Démarrage impossible :", err.message);
    process.exit(1);
  });
