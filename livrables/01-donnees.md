# Chapitre 1 — brouillons

## Livrable 1 — Justifie ton modèle

- **Lignes de frais → embarquées** dans la fiche : elles sont toujours lues avec leur fiche et jamais seules,
  et leur nombre reste petit (quelques dizaines par mois), donc une fiche = un document, lu en une seule opération.
- **Historique des états → embarqué** : il est petit, lu avec la fiche, et sert à la traçabilité (qui a
  clôturé / validé, et quand).
- **Visiteur → référencé** (`ObjectId`) : il est partagé par plusieurs fiches et ses informations changent ;
  le recopier dans chaque fiche créerait des incohérences le jour où il change de nom ou d'email.
- **Barème → référencé** dans sa propre collection `typesFrais` : c'est une donnée de référence commune à
  toutes les fiches, qui évolue (GSB change ses tarifs), donc on la modifie à un seul endroit.

---

## Livrable 2 — Casser la règle exprès

📸 **À exécuter toi-même** dans mongosh (onglet Atlas ou Compass), après `npm run seed`.

```js
use gsb_applifrais

// 1) une 2ᵉ fiche pour Bunisset en 2026-06 (il en a déjà une)
const b = db.visiteurs.findOne({ email: "bunisset@gsb.fr" })._id
db.fiches.insertOne({ visiteur: b, mois: "2026-06", etat: "CR" })

// 2) une fiche avec un état inconnu
db.fiches.insertOne({ visiteur: b, mois: "2026-07", etat: "ZZ" })
```

Erreurs attendues (note les messages **exacts** que tu obtiens) :
1. `E11000 duplicate key error … index: visiteur_1_mois_1` → c'est l'**index unique** `{ visiteur, mois }`
   qui bloque : la règle « une fiche par visiteur et par mois » est gravée dans la base.
2. `Document failed validation` (code **121**) → c'est le **validateur `$jsonSchema`** posé sur la
   collection (`backend/src/config/validation.js`) : `etat` doit appartenir à CR/CL/VA/MP/RB.

✅ **Résultat réel** (rejoué le 12/11/2026, voir `preuves/mongosh-livrables-2-1ter-index.txt`) :
```
MongoServerError code 11000 : E11000 duplicate key error collection: gsb_applifrais.fiches
  index: visiteur_1_mois_1 dup key: { visiteur: ObjectId('…'), mois: "2026-06" }
MongoServerError code 121 : Document failed validation
  → propertyName: 'etat', operatorName: 'enum', reason: 'value was not found in enum', consideredValue: 'ZZ'
```

Phrase type : « La 1ʳᵉ insertion est bloquée par l'index unique, la 2ᵉ par le validateur `$jsonSchema` :
deux barrières dans la base elle-même, qui tiennent même quand on contourne l'API. »

---

## Livrable 3 — Fiche de défense « modélisation » (demi-page)

**Le besoin.** GSB veut suivre les frais mensuels de ses visiteurs médicaux : un visiteur saisit et
clôture sa fiche, un comptable la valide. Une fiche s'affiche toujours en entier.

**Les décisions.** J'ai choisi une base documentaire (MongoDB) parce qu'une fiche de frais est un objet
complet, lu et écrit d'un bloc. J'embarque dans la fiche ce qui ne vit jamais sans elle : les lignes
forfaitisées, les lignes hors forfait et l'historique des états. Je référence ce qui est partagé et
mutable : le visiteur (un visiteur a plusieurs fiches et peut changer d'email) et le barème (une donnée
de référence que GSB fait évoluer), rangé dans la collection `typesFrais`. Le total n'est pas stocké :
c'est un champ calculé (virtual), donc toujours juste.

**Le MLD relationnel équivalent.** En SQL, j'aurais eu 5 tables — VISITEUR, FICHE, LIGNE_FORFAIT,
LIGNE_HORS_FORFAIT, TYPE_FRAIS — avec 4 clés étrangères et un JOIN à chaque affichage d'une fiche. En
documentaire, les deux tables de lignes disparaissent dans la fiche : 5 tables deviennent 3 collections,
par conception. La limite à connaître : un document ne dépasse pas 16 Mo ; une fiche mensuelle fait
moins de 5 Ko, donc aucun risque.

**Les garanties d'intégrité.** Index unique `{ visiteur, mois }` (une fiche par mois), `enum` sur l'état
et le rôle, champs `required`, validation `$jsonSchema` dans la base (défense en profondeur), et un
index `{ etat }` pour les requêtes du comptable, prouvé par `explain()` (IXSCAN).

---

## Livrable 1 ter — Dix requêtes mongosh

💻 Requêtes prêtes ; 📸 **note toi-même le résultat** de chacune (après `npm run seed`).

```js
use gsb_applifrais

// 1. toutes les fiches clôturées
db.fiches.find({ etat: "CL" })

// 2. $in — les fiches clôturées ou validées
db.fiches.find({ etat: { $in: ["CL", "VA"] } })

// 3. $gt — les fiches qui ont au moins un frais hors forfait de plus de 20 €
db.fiches.find({ "lignesHorsForfait.montant": { $gt: 20 } })

// 4. projection — seulement le mois et l'état
db.fiches.find({}, { mois: 1, etat: 1, _id: 0 })

// 5. tri + limite — les 3 fiches les plus récentes
db.fiches.find().sort({ mois: -1 }).limit(3)

// 6. countDocuments — combien de fiches encore « créées » ?
db.fiches.countDocuments({ etat: "CR" })

// 7. $ne — les fiches qui ne sont plus modifiables
db.fiches.find({ etat: { $ne: "CR" } }, { mois: 1, etat: 1 })

// 8. $regex — les fiches de l'année 2026
db.fiches.find({ mois: { $regex: /^2026/ } }).count()

// 9. $push — ajouter un frais à la fiche de juin de Bunisset
const b = db.visiteurs.findOne({ email: "bunisset@gsb.fr" })._id
db.fiches.updateOne(
  { visiteur: b, mois: "2026-06" },
  { $push: { lignesHorsForfait: { date: new Date(), libelle: "Taxi", montant: 18 } } }
)

// 10. $set — passer la fiche de mai de Cottet en « clôturée »
const c = db.visiteurs.findOne({ email: "cottet@gsb.fr" })._id
db.fiches.updateOne({ visiteur: c, mois: "2026-05" }, { $set: { etat: "CL" } })

// bonus (chapitre 5) — prouver que l'index sert
db.fiches.find({ etat: "CL" }).explain("executionStats").queryPlanner.winningPlan
```

✅ **Résultats réels** (juste après `npm run seed`, détail dans `preuves/mongosh-livrables-2-1ter-index.txt`) :

| # | Résultat |
|---|---|
| 1 | 1 fiche : Bunisset 2026-05 (CL) |
| 2 | 2 fiches : 2026-05 (CL) et 2026-04 (VA, Tusseau) |
| 3 | 1 fiche : 2026-05 de Bunisset (« Train Paris » 23,50 €) |
| 4 | 4 lignes `{ mois, etat }` sans `_id` |
| 5 | 2026-06, 2026-05, 2026-05 |
| 6 | 2 |
| 7 | 2 fiches : 2026-05 (CL) et 2026-04 (VA) |
| 8 | 4 |
| 9 | `matchedCount: 1, modifiedCount: 1` |
| 10 | `matchedCount: 1, modifiedCount: 1` |
| bonus | `FETCH` ← `IXSCAN` sur `etat_1` : 2 clés examinées, 2 documents lus, 2 renvoyés. Sur `mois` seul (pas d'index) : `COLLSCAN`, 4 documents lus. |

⚠ Les requêtes 9 et 10 modifient la base : relance `npm run seed` ensuite pour revenir au jeu de test.
