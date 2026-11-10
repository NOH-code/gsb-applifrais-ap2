# Chapitres 2, 3 et 4 — brouillons

## Livrable 4 — Le bon verbe, le bon code

| Action | Verbe + adresse | Code de succès / d'erreur |
|---|---|---|
| (a) ajouter un frais à une fiche | `POST /api/v1/fiches/:id/lignes` | **201 Created** (on crée une ligne) |
| (b) consulter l'historique d'une fiche | `GET /api/v1/fiches/:id` (l'historique est embarqué dans la fiche) | **200 OK** |
| (c) valider une fiche déjà validée | `PUT /api/v1/fiches/:id/valider` | **409 Conflict** : l'action est impossible dans cet état |

---

## Livrable 2 bis — L'API répond

📸 **À faire toi-même** : `npm run dev` (à la racine), puis dans Postman `GET http://localhost:3000/api/health`.
Captures : les lignes « MongoDB connecté » et « API prête » dans le terminal, et la réponse `{ "status": "ok" }`.

---

## Livrable 5 — Expliquer à un non-informaticien

« On ne garde jamais ton mot de passe tel quel : on garde une sorte d'empreinte digitale calculée à partir
de lui. Avec l'empreinte, impossible de retrouver le mot de passe ; mais quand tu te connectes, on recalcule
l'empreinte de ce que tu tapes et on compare. Si la base est volée, le voleur n'a que des empreintes.
Ensuite, on te remet un bracelet de festival (le jeton) : tout le monde peut lire ce qui est écrit dessus,
mais il porte un tampon que seul l'organisateur sait faire. Si quelqu'un modifie le bracelet, le tampon ne
correspond plus et on le refuse : pas besoin de le cacher, il suffit qu'on ne puisse pas l'imiter. »

---

## Livrable 5 bis — Falsifie un jeton

📸 **À faire toi-même** : copie ton jeton (réponse du login), colle-le sur jwt.io, remplace `"visiteur"` par
`"comptable"` dans la partie données, copie le jeton modifié et appelle `GET /api/v1/auth/me` avec
`Authorization: Bearer <jeton modifié>`.

Résultat attendu : **401** `{"error":"Jeton invalide ou expiré"}`.
Explication : jwt.io a changé les données mais n'a pas la clé secrète du serveur (`JWT_SECRET`) ; la
signature ne correspond plus aux nouvelles données, donc `jwt.verify` dans `requireAuth`
(`backend/src/middlewares/auth.js`) rejette le jeton.

---

## Livrable 4 ter — La connexion de bout en bout

📸 **À faire toi-même** dans Postman :
1. `POST http://localhost:3000/api/v1/auth/login` — Body → raw → JSON :
   `{ "email": "bunisset@gsb.fr", "password": "gsb123" }` → copie `token`.
2. `GET http://localhost:3000/api/v1/auth/me` — onglet Authorization → Bearer Token → colle le jeton.
   Réponse attendue : `{ "id": "…", "role": "visiteur" }`.

---

## Livrable 6 — Prouve l'étanchéité

📸 **À faire toi-même**, connecté en Bunisset (visiteur) :
- (a) `PUT /api/v1/fiches/<id d'une fiche CL>/valider` → **403** « Accès refusé : action réservée au rôle comptable ».
  La défense : le **rôle** — `requireRole("comptable")` dans `routes/fiches.routes.js` arrête la requête avant le contrôleur.
- (b) `GET /api/v1/fiches/<id de la fiche de Cottet>` → **403** « Accès refusé ».
  La défense : la **propriété** (anti-IDOR) — le contrôleur `lire` compare `fiche.visiteur` à `req.user.id`.

Pour trouver les id : connecte-toi en Lacombe (comptable), `GET /api/v1/fiches`, et copie les `_id`.

---

## Livrable 4 bis — Lis le code comme le jury

**`cloturer`** (`controllers/fiches.controller.js`)
1. id valide ? `assertId` → **400**
2. la fiche existe ? → **404**
3. c'est bien SA fiche ? `String(fiche.visiteur) !== req.user.id` → **403**
4. l'état est CR ? → **409**
(et avant tout, dans la route : connecté → 401, rôle visiteur → 403)

**`ajouterLigne`**
1. id valide → **400** · 2. données valides (Zod : date, libellé 1-100 caractères, montant > 0) → **400**
3. existe → **404** · 4. propriétaire → **403** · 5. état CR → **409**

**Pourquoi `valider` ne vérifie pas la propriété ?** Parce que le comptable ne valide jamais *ses* fiches :
il valide celles de **tous** les visiteurs. Le contrôle pertinent n'est pas « est-ce à toi ? » mais « as-tu
le rôle comptable ? », et il est fait par `requireRole("comptable")` dans la route. Le contrôleur garde
l'id (400), l'existence (404) et l'état CL (409).
