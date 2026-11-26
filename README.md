# GSB AppliFrais

Gestion des frais des visiteurs médicaux. React · Express · MongoDB Atlas · S3.
Projet AP2 — BTS SIO SLAM, 2ᵉ année.

## Lancer

1. `cp backend/.env.example backend/.env` puis remplir (URI Atlas, `JWT_SECRET`, clés S3)
   et `cp frontend/.env.example frontend/.env`
2. `npm install && npm --prefix backend install && npm --prefix frontend install`
3. `npm run seed` (jeu de test ; ⚠ efface puis recrée les données)
4. `npm run dev` → http://localhost:5173

### ⚠ Variante sans compte cloud (Docker, hors guide)

Pour tester ou faire une démo de secours (par exemple si le réseau de l'école bloque Atlas) :
`docker compose up -d` lance une base MongoDB (port 27018) et un stockage compatible S3 (port 9100),
avec le bucket déjà créé. Dans `backend/.env`, utiliser les valeurs locales indiquées en bas de
`backend/.env.example`, puis `npm run seed` et `npm run dev`. Le code ne change pas : seul le `.env` change.

## Tests et preuves

- `livrables/preuves/tests-api.txt` : 23 vérifications de l'API sur une vraie base (codes 200/201/400/401/403/409/429).
- `livrables/preuves/tests-ocr.txt` : OCR d'un ticket + stockage S3 + liens signés.
- `livrables/preuves/mongosh-livrables-2-1ter-index.txt` : erreurs E11000 / 121, dix requêtes, `explain()` IXSCAN.
- `livrables/postman/AppliFrais.postman_collection.json` : collection Postman des captures (tests intégrés).
- `livrables/captures/` : captures du front (parcours de démo complet).

Comptes (mot de passe `gsb123`) : `bunisset@gsb.fr`, `cottet@gsb.fr`, `tusseau@gsb.fr` (visiteurs) · `lacombe@gsb.fr`, `nohann@gsb.fr` (comptables).
Autres visiteurs : `cottet@gsb.fr`, `tusseau@gsb.fr` (même mot de passe).

## Architecture

```
React (5173) ──► API Express /api/v1 (3000) ──► MongoDB Atlas  +  bucket S3 privé
   la salle          la cuisine                    le stock         les reçus
```

```
gsb-applifrais/
├── package.json          # scripts racine (concurrently)
├── backend/              # l'API Express (port 3000)
│   ├── .env              # secrets — IGNORÉ par Git
│   ├── .env.example      # modèle committé
│   └── src/
│       ├── server.js     # démarrage
│       ├── app.js        # middlewares + routes
│       ├── seed.js       # jeu de test
│       ├── config/       # db.js · bareme.js · s3.js · validation.js
│       ├── models/       # visiteur · fiche · typeFrais
│       ├── controllers/  # auth · fiches · ocr · stats
│       ├── routes/       # index + auth + fiches + stats
│       ├── middlewares/  # auth (requireAuth/requireRole) · errorHandler
│       ├── validators/   # schemas.js (Zod)
│       ├── services/     # stockage.js (S3)
│       └── utils/        # AppError · asyncHandler
└── frontend/             # le front React/Vite (port 5173)
    ├── .env              # VITE_API_URL — IGNORÉ par Git
    └── src/
        ├── main.jsx      # point d'entrée + routeur + garde
        ├── services/     # api.js (appels réseau centralisés) · format.js
        └── components/   # Login · Liste · Detail · Layout · ScanRecu · NotFound
```

## Routes de l'API

| Verbe | Route | Qui | Rôle |
|---|---|---|---|
| POST | `/api/v1/auth/login` | public (5 échecs / 15 min) | connexion → jeton JWT |
| GET | `/api/v1/auth/me` | connecté | qui suis-je |
| GET | `/api/v1/fiches` | connecté | visiteur : ses fiches · comptable : toutes |
| POST | `/api/v1/fiches` | visiteur | créer la fiche d'un mois |
| GET | `/api/v1/fiches/:id` | propriétaire ou comptable | lire une fiche |
| PUT | `/api/v1/fiches/:id/forfait` | visiteur propriétaire, fiche CR | quantités forfaitisées |
| POST | `/api/v1/fiches/:id/lignes` | visiteur propriétaire, fiche CR | ajouter un frais hors forfait |
| PUT | `/api/v1/fiches/:id/cloturer` | visiteur propriétaire, fiche CR | CR → CL |
| PUT | `/api/v1/fiches/:id/valider` | comptable, fiche CL | CL → VA |
| POST | `/api/v1/fiches/:id/analyse` | visiteur propriétaire, fiche CR | OCR d'un reçu (propose, n'enregistre rien) |
| GET | `/api/v1/fiches/:id/justificatif?cle=` | propriétaire ou comptable | lien signé S3 (5 min) |
| GET | `/api/v1/stats/par-type` | comptable | total remboursé par type de frais |
| GET | `/api/health` | public | l'API répond |

## Sécurité (résumé)

bcrypt (coût 12) · JWT signé, 8 h · rôles et propriété vérifiés côté serveur (anti-IDOR) ·
validation Zod des entrées (anti-injection NoSQL) · helmet, CORS en liste blanche, `X-Powered-By` coupé ·
rate limiting sur le login · bucket S3 privé + liens signés · index unique et `$jsonSchema` dans la base.
