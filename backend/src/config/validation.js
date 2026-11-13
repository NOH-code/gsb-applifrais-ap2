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

const creerAvecValidateur = (db) =>
  db.createCollection("fiches", { validator: validateurFiches, validationLevel: "strict" });

// ⚠ Appelé UNIQUEMENT par seed.js (qui efface de toute façon les fiches).
async function appliquerValidation(db) {
  const existe = await db.listCollections({ name: "fiches" }).hasNext();
  if (!existe) return creerAvecValidateur(db); // première fois : on crée avec le validateur

  try {
    // la collection existe : on lui ajoute le validateur (commande du guide 1.8)
    await db.command({ collMod: "fiches", validator: validateurFiches, validationLevel: "strict" });
  } catch (err) {
    // Un utilisateur Atlas « Read and write to any database » n'a pas le droit collMod :
    // MongoDB répond 13 (Unauthorized), Atlas répond 8000 (AtlasError, « user is not allowed
    // to do action [collMod] »). Repli : on supprime la collection et on la recrée avec son validateur.
    const refuse = err.code === 13 || (err.code === 8000 && /collMod/.test(err.message));
    if (!refuse) throw err;
    console.warn("collMod non autorisé pour ce compte : la collection fiches est recréée avec son validateur");
    await db.dropCollection("fiches");
    await creerAvecValidateur(db);
  }
}

module.exports = { appliquerValidation, validateurFiches };
