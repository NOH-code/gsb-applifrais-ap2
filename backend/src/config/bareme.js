// ⚠ Fichier NON fourni par le guide (il est seulement importé au 1.6).
//
// Le problème : le virtual « total » (fiche.model.js) est SYNCHRONE, il ne peut
// pas aller lire la base à chaque calcul. Mais le guide veut que le barème soit
// une donnée en base (collection typesFrais, 1.4), pas une constante en dur.
//
// La solution : au démarrage de l'API, on charge les tarifs ACTIFS de typesFrais
// en mémoire (un « cache »). montant(code) lit ce cache. La base reste la source
// unique ; si GSB change un tarif, on relance l'API (ou on rappelle charger()).

const tarifs = {}; // ex. { KM: 0.62, EF: 110, NUI: 80, REP: 25 }

async function charger() {
  const TypeFrais = require("../models/typeFrais.model"); // require ici : évite une boucle d'import
  const types = await TypeFrais.find({ actif: true }).lean();
  for (const cle of Object.keys(tarifs)) delete tarifs[cle];
  for (const t of types) tarifs[t.code] = t.montant;
  if (types.length === 0) console.warn("Barème vide : lance « npm run seed »");
  return tarifs;
}

function montant(code) {
  return tarifs[code] ?? 0;
}

module.exports = { charger, montant };
