# Chapitres 5 et 6 — brouillons

## Livrable 7 — Ton tableau de bord

Le pipeline `GET /api/v1/stats/par-type` (`controllers/stats.controller.js`), étape par étape :
- **`$match`** garde seulement les fiches validées, mises en paiement ou remboursées (on filtre tôt, c'est plus rapide).
- **`$unwind`** « déplie » le tableau `lignesForfait` : une fiche à 3 lignes devient 3 documents.
- **`$lookup`** va chercher dans `typesFrais` le type dont le `code` correspond, pour avoir son libellé et son prix.
- **`$group`** regroupe par libellé et additionne `quantité × montant`.
- **`$sort`** classe du plus gros total au plus petit.

Résultat attendu avec le jeu de test : Repas restaurant 200 · Frais kilométrique 186 · Forfait étape 110.

**Autre statistique utile au comptable : le total des frais par visiteur et par mois** (pour repérer un
visiteur dont les frais explosent).

```js
Fiche.aggregate([
  { $match: { etat: { $in: ["VA", "MP", "RB"] } } },
  { $lookup: { from: "visiteurs", localField: "visiteur", foreignField: "_id", as: "v" } },
  { $unwind: "$v" },
  { $project: { mois: 1, nom: "$v.nom", horsForfait: { $sum: "$lignesHorsForfait.montant" } } },
  { $group: { _id: { nom: "$nom", mois: "$mois" }, horsForfait: { $sum: "$horsForfait" } } },
  { $sort: { horsForfait: -1 } },
]);
```
(Ici on ne totalise que les frais hors forfait ; pour le forfait, il faudrait en plus le `$unwind` + `$lookup` du barème.)

---

## Livrables 6 bis et 6 ter — Le total réactif

💻 Code fourni : [code/Addition.jsx](code/Addition.jsx) et [code/Saisie.jsx](code/Saisie.jsx).
📸 Pour la capture : copie le fichier dans `frontend/src/components/`, puis affiche-le temporairement
(par exemple en remplaçant `<Liste />` par `<Addition />` dans `main.jsx`), lance `npm run dev`, tape des
valeurs, fais ta capture… et remets `main.jsx` comme avant.
Vérification 6 ter : 100 km + 2 repas → 100 × 0,62 + 2 × 25 = **112,00 €**.

---

## Livrable 8 — Le trajet d'un clic « Valider »

1. Le comptable clique **Valider** : `Detail.jsx` appelle `action(() => FichesAPI.valider(id))`.
2. `api.js` envoie `PUT /api/v1/fiches/:id/valider` avec le jeton dans `Authorization: Bearer …`.
3. Express : `requireAuth` vérifie la signature (sinon 401), puis `requireRole("comptable")` vérifie le rôle (sinon 403).
4. Le contrôleur `valider` : id valide (400), fiche existante (404), état CL (sinon 409) ; il passe la fiche
   en VA et ajoute `{ etat: "VA", par: <id du comptable>, date }` à l'historique, puis `save()` dans Atlas.
5. L'API renvoie la fiche mise à jour en JSON (avec le total calculé et le nom du visiteur).
6. React remplace la fiche dans son état (`setFiche`) → l'écran se redessine : état « Validée », le bouton disparaît.

---

## Livrable 6a — Le cas d'erreur

📸 **À faire toi-même** : sur l'écran de connexion, mot de passe `faux` → capture du message rouge.

Trajet de l'erreur : le contrôleur `login` ne trouve pas de correspondance bcrypt → `throw new
AppError("Identifiants invalides", 401)` → `asyncHandler` passe l'erreur à `errorHandler` → réponse
**401** `{ "error": "Identifiants invalides" }` → dans `api.js`, `lireReponse` voit `!res.ok` et lance
`new Error(b.error)` → `Login.jsx` l'attrape dans son `catch` → `setErreur(err.message)` → React
redessine et affiche le `<p className="erreur">`.

(Remarque : le code du guide déconnectait sur **tout** 401, ce qui rechargeait la page et effaçait le
message. On a gardé ce comportement partout sauf sur `/auth/login`.)

---

## Livrable 6b — Le même composant, deux rôles

📸 Captures « Mes fiches » (Bunisset) et « Toutes les fiches » (Lacombe). Les 3 différences et leur ligne
de code (`frontend/src/components/Liste.jsx`) :
1. **Le titre** : `{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}`
2. **La colonne Visiteur** : `{role === "comptable" && <th>Visiteur</th>}` (et la cellule correspondante)
3. **Le formulaire « Nouvelle fiche »** n'apparaît que pour le visiteur (`{role === "visiteur" && (<form…>)}`),
   et le bouton **Valider** que pour le comptable sur une fiche CL.

Et une différence invisible mais essentielle : le comptable voit plus de **lignes**, car c'est l'API qui
filtre (`lister` : `{}` pour le comptable, `{ visiteur: req.user.id }` pour le visiteur).

---

## Livrable 6c — Le parcours complet & script de démo

📸 Captures à faire dans l'ordre. Script à dire pendant la démo :

1. **Connexion Bunisset** — « `POST /auth/login` : Zod valide le format, bcrypt compare le hash, l'API me rend un JWT signé. »
2. **Créer la fiche de juillet** (2026-07) — « `POST /fiches` : réservé au rôle visiteur ; l'index unique
   interdit une 2ᵉ fiche pour le même mois (essayez : 409). »
3. **Saisir 120 km + Enregistrer** — « `PUT /fiches/:id/forfait` : propriété et état CR vérifiés ; le total
   est recalculé par le serveur, pas par le navigateur. »
4. **Ajouter un frais « Parking 8 € »** — « `POST /fiches/:id/lignes` : Zod refuse un montant négatif ; le total change. »
5. **Clôturer** — « `PUT /fiches/:id/cloturer` : CR → CL, l'historique note qui et quand ; plus rien n'est modifiable. »
6. **Déconnexion, connexion Lacombe** — « Même écran, autre rôle : titre, colonne Visiteur, bouton Valider. »
7. **Valider** — « `PUT /fiches/:id/valider` : `requireRole("comptable")` ; un visiteur obtiendrait 403. »
