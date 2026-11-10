# Chapitres L et D — brouillons

## Livrable L — Fiche d'oral

| Question probable du jury | Ma réponse en 3 points | Preuve à montrer |
|---|---|---|
| « Pourquoi ce modèle de données ? » | 1. une fiche est lue d'un bloc → j'embarque lignes et historique · 2. je référence ce qui est partagé et mutable (visiteur, barème) · 3. 5 tables SQL → 3 collections, zéro JOIN pour lire une fiche | `models/fiche.model.js` + le MLD équivalent |
| « Comment gères-tu la sécurité ? » | 1. bcrypt coût 12 + JWT signé, 8 h · 2. rôles ET propriété vérifiés côté serveur (anti-IDOR) · 3. Zod contre l'injection, helmet, CORS, rate limiting | `routes/fiches.routes.js` + démo Postman (403, 400, 429) |
| « Et les données personnelles (RGPD) ? » | 1. reçus dans un bucket S3 privé · 2. liens signés de 5 min, délivrés après contrôle des droits · 3. hébergement en Europe (Paris) | `services/stockage.js`, `controllers/ocr.controller.js` |
| « Montre une requête complexe. » | 1. `$match` filtre tôt · 2. `$unwind` + `$lookup` joignent le barème · 3. `$group` totalise ; et `explain()` prouve l'index (IXSCAN) | `controllers/stats.controller.js` + `explain` dans mongosh |
| « Fais une démo. » | 1. visiteur : créer, saisir, clôturer · 2. comptable : voir toutes les fiches, valider · 3. à chaque clic je nomme la route et le contrôle serveur | le script du Livrable 6c |

---

## Livrable 12 bis — L'historique raconte le projet

📸 **À faire toi-même** : à la racine, `git log --oneline --graph` → capture.
L'historique contient déjà un commit par chapitre et la branche `feature/ocr` fusionnée dans `main`.

---

## Livrable 13 — L'appli en ligne (bonus, chapitre D)

À faire toi-même (comptes chez les hébergeurs) :
1. Pousser le dépôt sur GitHub (⚠ vérifier avant que `.env` n'y est pas : `git ls-files | grep .env` ne doit
   montrer que les `.env.example`).
2. Render → Web Service, dossier `backend`, build `npm install`, start `npm start`, recopier les variables du
   `.env` dans « Environment Variables ». `CLIENT_URL` = l'URL publique du front.
3. Netlify → base `frontend`, build `npm run build`, publish `frontend/dist`, variable
   `VITE_API_URL=https://<ton-api>.onrender.com/api/v1`.
4. Atlas → Network Access : autoriser l'IP de Render (ou `0.0.0.0/0` pour un projet d'école).

Risque introduit par la mise en ligne, à citer : `0.0.0.0/0` ouvre la base à toute adresse IP (seul le
mot de passe protège alors) ; il faut aussi HTTPS partout et des secrets jamais versionnés.
