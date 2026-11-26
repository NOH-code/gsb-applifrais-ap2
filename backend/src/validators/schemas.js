// Les schémas Zod, réunis en un seul endroit (validators/schemas.js de l'arborescence du guide).
// Le guide les écrit directement dans les contrôleurs (3.7, 4.4) ; on les a rassemblés ici,
// le contenu est le même. Rôle : refuser en 400 tout ce qui n'a pas le bon TYPE et la bonne
// FORME, AVANT de toucher la base — c'est la parade à l'injection NoSQL (guide 8.2).
const { z } = require("zod");

// POST /auth/login — un { "$gt": "" } n'est pas une chaîne → rejeté
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// POST /fiches
const moisSchema = z.object({
  mois: z.string().regex(/^\d{4}-\d{2}$/, "Format attendu : AAAA-MM"),
});

// POST /fiches/:id/lignes — frais hors forfait
const ligneSchema = z.object({
  date: z.coerce.date(),
  libelle: z.string().min(1).max(100),
  montant: z.coerce.number().positive(),
  justificatif: z.string().optional(),
});

// ⚠ Ajout (route PUT /fiches/:id/forfait citée par la maquette écran 3, code non fourni)
const forfaitSchema = z.object({
  lignesForfait: z.array(z.object({
    codeType: z.enum(["KM", "EF", "NUI", "REP"]),
    quantite: z.coerce.number().int().min(0),
  })).max(4),
});

// ⚠ Ajout — GET /fiches?etat=CL : le filtre doit être un état connu (sinon 400)
const filtreSchema = z.object({
  etat: z.enum(["CR", "CL", "VA", "MP", "RB"]).optional(),
});

// ⚠ Ajout — PUT /fiches/:id/lignes/:ligneId/etat : le comptable refuse (RE) ou rétablit (EA)
const etatLigneSchema = z.object({
  etat: z.enum(["EA", "RE"]),
});

module.exports = { loginSchema, moisSchema, ligneSchema, forfaitSchema, filtreSchema, etatLigneSchema };
