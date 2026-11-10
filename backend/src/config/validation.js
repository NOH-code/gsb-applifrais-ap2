// ⚠ Fichier NON fourni tel quel par le guide : il reprend la commande collMod du 1.8
// et la rend rejouable (appelée par seed.js).
//
// 2ᵉ barrière, DANS MongoDB : même un insertOne direct en console est refusé
// (erreur 121) si la fiche n'a pas un mois au bon format ou un état connu.

const validateurFiches = {
  $jsonSchema: {
    bsonType: "object",
    required: ["visiteur", "mois", "etat"],
    properties: {
      mois: { bsonType: "string", pattern: "^[0-9]{4}-[0-9]{2}$" },
      etat: { enum: ["CR", "CL", "VA", "MP", "RB"] },
    },
  },
};

async function appliquerValidation(db) {
  const existe = await db.listCollections({ name: "fiches" }).hasNext();
  if (existe) {
    // la collection existe : on lui ajoute le validateur (commande du guide 1.8)
    await db.command({
      collMod: "fiches",
      validator: validateurFiches,
      validationLevel: "strict",
    });
  } else {
    // première fois : on crée la collection directement avec son validateur
    await db.createCollection("fiches", {
      validator: validateurFiches,
      validationLevel: "strict",
    });
  }
}

module.exports = { appliquerValidation, validateurFiches };
