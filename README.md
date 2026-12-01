# GSB AppliFrais

Application web de gestion des frais des visiteurs médicaux du laboratoire GSB.
Le **visiteur** saisit et clôture sa fiche de frais du mois ; le **comptable** la contrôle et la valide.

React · Express · MongoDB Atlas · S3 — projet AP2 du BTS SIO option SLAM (2ᵉ année).

![La fiche d'un visiteur : frais forfaitisés, frais hors forfait, scan d'un reçu](docs/captures/v06-detail-fiche.png)

## Documentation

| | |
|---|---|
| 📘 [Guide du visiteur](docs/guide-visiteur.md) | chaque écran du visiteur, avec captures annotées |
| 📗 [Guide du comptable](docs/guide-comptable.md) | chaque écran du comptable, avec captures annotées |
| 🛠️ [Documentation technique](docs/documentation-technique.md) | architecture, modèle de données, API, sécurité, installation, tests |
| 🎬 [Vidéo de démonstration](docs/video/demo-applifrais.mp4) | le parcours complet en 2 min 40, avec zooms, sous-titres et musique |

## Fonctionnalités

**Visiteur médical**
- se connecter (jeton JWT) et voir uniquement ses fiches ;
- créer la fiche d'un mois (une seule par mois) ;
- saisir ses frais forfaitisés (km, repas, nuitées, étapes) : le tarif vient du barème en base ;
- ajouter des frais hors forfait, à la main ou en **scannant un reçu** (OCR) ;
- suivre le calcul du total ⚠ et le rappel de la date limite ⚠ ;
- clôturer la fiche pour l'envoyer au comptable.

**Comptable**
- voir les fiches de tous les visiteurs, et ⚠ la liste des fiches à valider ;
- ouvrir les reçus par un lien signé valable 5 minutes ;
- ⚠ refuser ou rétablir un frais hors forfait ;
- valider une fiche clôturée ;
- ⚠ suivre le tableau de bord (fiches par état, forfaits remboursés par type).

⚠ = ajout en plus du guide du projet, marqué `⚠` dans le code et expliqué dans la
[documentation technique](docs/documentation-technique.md#9-écarts-et-ajouts-par-rapport-au-guide).

| Scan d'un reçu | Refus d'un frais par le comptable | Tableau de bord |
|---|---|---|
| ![Scan d'un reçu](docs/captures/v09-scan-proposition.png) | ![Frais refusé](docs/captures/c04-frais-refuse.png) | ![Tableau de bord](docs/captures/c07-tableau-de-bord.png) |

## Démarrage rapide

Prérequis : Node.js 22, un compte MongoDB Atlas (ou Docker Desktop), un bucket S3 pour les reçus.

```bash
cp backend/.env.example backend/.env       # remplir : URI Atlas, JWT_SECRET, accès S3
cp frontend/.env.example frontend/.env
npm install && npm --prefix backend install && npm --prefix frontend install
npm run seed                               # jeu de test (⚠ efface puis recrée les données)
npm run dev                                # API http://localhost:3000 · front http://localhost:5173
```

Vérification : http://localhost:3000/api/health répond `{"status":"ok"}`.

**⚠ Sans compte cloud** : `docker compose up -d` lance une base MongoDB (port 27018) et un stockage
compatible S3 (port 9100). Mettre dans `backend/.env` les valeurs locales indiquées en bas de
`backend/.env.example`, puis `npm run seed` et `npm run dev`. Sans stockage S3, tout marche sauf le scan
d'un reçu (réponse 503).

**Comptes de test** (mot de passe `gsb123`) : `bunisset@gsb.fr`, `cottet@gsb.fr`, `tusseau@gsb.fr` (visiteurs) ·
`lacombe@gsb.fr`, `nohann@gsb.fr` (comptables).

## Architecture

```mermaid
flowchart LR
    U["Navigateur<br/>React (5173)"] -- "JSON + jeton JWT" --> A["API Express<br/>/api/v1 (3000)"]
    A --> M[("MongoDB Atlas")]
    A --> S[("Bucket S3 privé<br/>reçus")]
    U -. "lien signé 5 min" .-> S
```

| Couche | Technologies |
|---|---|
| Front | React 19, Vite 8, react-router-dom 7 |
| API | Node 22, Express 5, Mongoose 9, Zod 4 |
| Sécurité | bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit |
| Reçus | multer 2, tesseract.js 7 (OCR), AWS SDK v3 (S3) |
| Base | MongoDB Atlas (MongoDB 8) |

Le détail (arborescence, modèle de données, les 15 routes de l'API, schémas) est dans la
[documentation technique](docs/documentation-technique.md).

## Sécurité

Mots de passe hachés avec bcrypt (coût 12) · jeton JWT signé, valable 8 h · rôles, propriétaire de la fiche et état
vérifiés par l'API (anti-IDOR) · validation Zod de toutes les entrées (anti-injection NoSQL) · 5 échecs de connexion
au plus par 15 min · helmet, CORS limité au front · bucket S3 privé et liens signés · index unique et `$jsonSchema`
dans la base · aucun secret dans Git (`.env` ignoré).

## Tests

- `livrables/preuves/` : tests de l'API sur une vraie base (codes 200, 201, 400, 401, 403, 409, 429), OCR et liens signés, requêtes mongosh et index.
- `livrables/postman/AppliFrais.postman_collection.json` : 16 requêtes avec tests, 16/16 avec Newman
  (`npx newman run livrables/postman/AppliFrais.postman_collection.json`).
- `docs/captures/` et `docs/video/` : le parcours complet dans l'interface.
