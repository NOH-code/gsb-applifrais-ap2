// ⚠ Fichier NON fourni par le guide (seulement cité : « npm run seed », « jeu de test »).
//
// Remet la base dans un état connu : le barème, le jeu de test officiel
// (Bunisset, Cottet, Tusseau = visiteurs ; Lacombe = comptable, mot de passe gsb123)
// et quelques fiches qui reproduisent les maquettes du chapitre É.
// Lancement : npm run seed   (⚠ efface puis recrée les données de test)

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const { appliquerValidation } = require("./config/validation");
const TypeFrais = require("./models/typeFrais.model");
const Visiteur = require("./models/visiteur.model");
const Fiche = require("./models/fiche.model");

const TYPES = [
  { code: "KM", libelle: "Frais kilométrique", montant: 0.62, unite: "km" },
  { code: "EF", libelle: "Forfait étape", montant: 110, unite: "étape" },
  { code: "NUI", libelle: "Nuitée hôtel", montant: 80, unite: "nuit" },
  { code: "REP", libelle: "Repas restaurant", montant: 25, unite: "repas" },
];

const PERSONNES = [
  { nom: "Bunisset", prenom: "Denis", email: "bunisset@gsb.fr", role: "visiteur", ville: "Lyon" },
  { nom: "Cottet", prenom: "Sylvain", email: "cottet@gsb.fr", role: "visiteur", ville: "Grenoble" },
  { nom: "Tusseau", prenom: "Louis", email: "tusseau@gsb.fr", role: "visiteur", ville: "Paris" },
  { nom: "Lacombe", prenom: "Sylvie", email: "lacombe@gsb.fr", role: "comptable", ville: "Paris" },
  // ⚠ Ajout (demande de Nohann, 26/11) : son propre compte comptable, même mot de passe de test
  { nom: "Joseph", prenom: "Nohann", email: "nohann@gsb.fr", role: "comptable", ville: "Paris" },
];

async function seed() {
  await connectDB();
  const db = mongoose.connection.db;
  // attendre que Mongoose ait fini de créer collections et index (sinon il « court » en parallèle)
  await Promise.all([TypeFrais.init(), Visiteur.init(), Fiche.init()]);

  // 2ᵉ barrière (guide 1.8) : le validateur $jsonSchema sur « fiches »
  await appliquerValidation(db);
  console.log("Validation $jsonSchema posée sur fiches");

  // on repart de zéro (deleteMany et pas drop : on garde validateur et index)
  await Promise.all([TypeFrais.deleteMany({}), Visiteur.deleteMany({}), Fiche.deleteMany({})]);
  await Promise.all([TypeFrais.syncIndexes(), Visiteur.syncIndexes(), Fiche.syncIndexes()]);

  await TypeFrais.insertMany(TYPES);

  const hash = await bcrypt.hash("gsb123", 12); // coût 12 (guide 3.2)
  const [bunisset, cottet, tusseau, lacombe] = await Visiteur.insertMany(
    PERSONNES.map((p) => ({ ...p, motDePasseHash: hash })));

  const ev = (etat, par, date) => ({ etat, par: par._id, date: new Date(date) });

  await Fiche.create([
    // Maquette écran 2 : Bunisset, juin, Créée, 74,30 € (100 km + péage 12,30)
    {
      visiteur: bunisset._id, mois: "2026-06", etat: "CR",
      lignesForfait: [{ codeType: "KM", quantite: 100 }, { codeType: "REP", quantite: 0 }, { codeType: "NUI", quantite: 0 }],
      lignesHorsForfait: [{ date: new Date("2026-06-03"), libelle: "Péage A7", montant: 12.3 }],
      historiqueEtats: [ev("CR", bunisset, "2026-06-01")],
    },
    // Maquette écran 4 : Bunisset, mai, Clôturée, 333,50 € → le comptable peut la valider
    {
      visiteur: bunisset._id, mois: "2026-05", etat: "CL",
      lignesForfait: [{ codeType: "KM", quantite: 250 }, { codeType: "REP", quantite: 3 }, { codeType: "NUI", quantite: 1 }],
      lignesHorsForfait: [{ date: new Date("2026-05-14"), libelle: "Train Paris", montant: 23.5 }],
      historiqueEtats: [ev("CR", bunisset, "2026-05-01"), ev("CL", bunisset, "2026-05-31")],
    },
    // Maquette écran 4 : Cottet, mai, Créée, 160,00 €
    {
      visiteur: cottet._id, mois: "2026-05", etat: "CR",
      lignesForfait: [{ codeType: "EF", quantite: 1 }, { codeType: "REP", quantite: 2 }],
      historiqueEtats: [ev("CR", cottet, "2026-05-02")],
    },
    // Fiche validée de Tusseau : alimente la stat par-type (guide 5.2 : Repas 200, KM 186, Étape 110)
    {
      visiteur: tusseau._id, mois: "2026-04", etat: "VA",
      lignesForfait: [{ codeType: "KM", quantite: 300 }, { codeType: "REP", quantite: 8 }, { codeType: "EF", quantite: 1 }],
      historiqueEtats: [ev("CR", tusseau, "2026-04-01"), ev("CL", tusseau, "2026-04-30"), ev("VA", lacombe, "2026-05-05")],
    },
  ]);

  console.log(`Seed terminé : ${TYPES.length} types de frais, ${PERSONNES.length} comptes, 4 fiches`);
  console.log("Comptes (mot de passe gsb123) : bunisset, cottet, tusseau @gsb.fr (visiteurs) · lacombe, nohann @gsb.fr (comptables)");
}

seed()
  .catch((err) => { console.error("Seed en échec :", err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
