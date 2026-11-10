# Chapitres 7 et 8 — brouillons

## Livrable 9 — Données ou fichiers ?

| Élément | Où | Pourquoi |
|---|---|---|
| (a) le montant d'un frais | **MongoDB** | petite donnée structurée, lue avec la fiche, utilisée dans les calculs et les agrégations |
| (b) la photo du reçu | **S3** | fichier binaire lourd ; la fiche ne garde que sa **clé** (`justificatifs/…jpg`) |
| (c) l'email du visiteur | **MongoDB** | donnée structurée qu'on interroge (login par email, index unique) |
| (d) un export PDF de 4 Mo | **S3** | fichier volumineux : il gonflerait la base et approcherait la limite de 16 Mo par document |

**Le lien signé et le RGPD** : le bucket est privé, et l'API ne livre qu'une URL temporaire (5 min) après
avoir vérifié que le demandeur a le droit de voir ce reçu ; personne ne peut deviner l'adresse d'un reçu,
et un lien partagé par erreur cesse vite de fonctionner — l'accès à la donnée personnelle reste limité.

---

## Livrable 10 — Mini-rapport de sécurité (3 risques)

| Risque OWASP | Comment je l'exploiterais | Comment l'appli le bloque |
|---|---|---|
| **A01 — Contrôle d'accès cassé** : accéder à ce qu'on n'a pas le droit de voir/faire | Connecté en Bunisset, je change l'id dans `GET /fiches/:id` pour lire la fiche de Cottet (IDOR), ou j'appelle `PUT /fiches/:id/valider` | Propriété vérifiée dans chaque contrôleur (`String(fiche.visiteur) !== req.user.id` → 403) et `requireRole("comptable")` sur `/valider` → 403 |
| **A03 — Injection** : détourner une requête avec des données piégées | J'envoie au login `{"email":{"$gt":""},"password":{"$gt":""}}` pour que `findOne` matche n'importe quel compte | `loginSchema` (Zod, `validators/schemas.js`) exige des chaînes : l'objet est rejeté en **400** avant d'atteindre la base |
| **A07 — Authentification faible** : deviner un mot de passe | Je lance des milliers d'essais de mots de passe sur `POST /auth/login` (brute force) | `express-rate-limit` : 5 échecs / 15 min → **429** ; mots de passe hashés en bcrypt (coût 12) ; JWT expirant en 8 h |

---

## Livrable 10 bis — Rapport d'audit (4 attaques)

📸 **À rejouer toi-même dans Postman** (API lancée, `npm run seed` fait). Une capture par attaque.

| Attaque | Requête | Résultat attendu | Défense (code) |
|---|---|---|---|
| Injection NoSQL (A03) | `POST /api/v1/auth/login` body `{"email":{"$gt":""},"password":{"$gt":""}}` | **400** « Données invalides » | `loginSchema.parse` — `controllers/auth.controller.js` |
| Rôle (A01) | jeton Bunisset, `PUT /api/v1/fiches/<id fiche CL>/valider` | **403** | `requireRole("comptable")` — `routes/fiches.routes.js` |
| IDOR (A01) | jeton Bunisset, `GET /api/v1/fiches/<id fiche de Cottet>` | **403** | contrôle de propriété — `fiches.controller.js` → `lire` |
| Brute force (A07) | 6 × `POST /auth/login` avec un mauvais mot de passe | 5 × **401** puis **429** | `limiteLogin` — `routes/auth.routes.js` |

⚠ Après le test brute force, le login est bloqué 15 min **depuis ton IP** : relance l'API (`Ctrl+C` puis
`npm run dev`) pour remettre le compteur à zéro avant la suite.

**Trame du rapport (1 page)** — pour chaque faille : le risque en une phrase · la preuve (capture) · la
défense · le fichier concerné. Termine par la limite honnête : en production il faudrait en plus HTTPS
obligatoire, le jeton dans un cookie `httpOnly` plutôt que `localStorage`, des journaux d'accès, une
revue régulière (outils : OWASP ZAP, Semgrep).
