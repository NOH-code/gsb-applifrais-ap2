# Documentation technique

Cette page décrit comment l'application est construite : les choix techniques, le modèle de données, l'API,
la sécurité, l'installation et les tests. Pour l'utilisation, voir le [guide du visiteur](guide-visiteur.md)
et le [guide du comptable](guide-comptable.md).

Le projet suit le guide « AppliFrais, comprendre chaque choix ». Le code ajouté en dehors de ce guide est marqué
`⚠` dans les commentaires et listé à la [section 9](#9-écarts-et-ajouts-par-rapport-au-guide).

[← Sommaire](README.md)

---

## 1. Contexte et besoin

Le laboratoire GSB rembourse les frais de ses **visiteurs médicaux**. Chaque mois, un visiteur remplit une
**fiche de frais** :

- des **frais forfaitisés**, saisis en quantités (kilomètres, repas, nuitées, forfaits étape), dont le prix vient d'un barème ;
- des **frais hors forfait**, saisis un par un (date, libellé, montant), avec si besoin la photo du reçu.

Il **clôture** sa fiche. Un **comptable** la contrôle, peut refuser un frais hors forfait, puis la **valide**.

| Acteur | Ce qu'il peut faire |
|---|---|
| Visiteur | se connecter · créer la fiche d'un mois · saisir le forfait et les frais hors forfait · scanner un reçu · clôturer |
| Comptable | se connecter · voir toutes les fiches et celles à valider · ouvrir les reçus · refuser ou rétablir un frais · valider · consulter le tableau de bord |

---

## 2. Technologies

| Couche | Technologie | Rôle |
|---|---|---|
| Interface | React 19 · Vite 8 · react-router-dom 7 | application d'une seule page, sur le port 5173 |
| API | Node 22 · Express 5 | API REST versionnée `/api/v1`, sur le port 3000 |
| Accès aux données | Mongoose 9 | schémas, validation, index, champ calculé `total` |
| Base de données | MongoDB Atlas (MongoDB 8) | base `gsb_applifrais`, hébergée dans le cloud |
| Fichiers | S3 (AWS, Cloudflare R2 ou stockage local compatible) | photos des reçus, bucket privé |
| OCR | tesseract.js 7 | lecture des tickets |
| Sécurité | bcryptjs · jsonwebtoken · Zod 4 · helmet · cors · express-rate-limit | mots de passe, jetons, validation, en-têtes, limite de tentatives |
| Envoi de fichiers | multer 2 | réception du reçu en mémoire (5 Mo au plus) |
| Outils | concurrently · nodemon · Docker Compose · Postman / Newman | lancement, rechargement, base locale, tests de l'API |

---

## 3. Architecture

```mermaid
flowchart LR
    U["Navigateur<br/>React (port 5173)"] -- "HTTP + JSON<br/>jeton JWT" --> A["API Express<br/>/api/v1 (port 3000)"]
    A -- "Mongoose" --> M[("MongoDB Atlas<br/>visiteurs · fiches · typesFrais")]
    A -- "SDK AWS v3" --> S[("Bucket S3 privé<br/>photos des reçus")]
    U -. "lien signé (5 min)" .-> S
```

Le navigateur ne parle qu'à l'API. Il n'accède au stockage que par un **lien signé** que l'API lui donne, après avoir vérifié ses droits.

Une requête traverse l'API dans cet ordre :

```mermaid
flowchart LR
    R[Requête] --> H["helmet<br/>CORS<br/>JSON"] --> T["requireAuth<br/>(jeton valide ?)"] --> RO["requireRole<br/>(bon rôle ?)"] --> C["Contrôleur<br/>Zod + propriété + état"] --> B[(Base)]
    C -- "erreur" --> E["errorHandler<br/>réponse JSON"]
```

### Arborescence

```
gsb_applifrais/
├── package.json            scripts racine : dev (API + front), seed
├── docker-compose.yml      ⚠ MongoDB et S3 en local (tests, démo de secours)
├── backend/
│   ├── .env.example        modèle des variables (sans valeur)
│   └── src/
│       ├── server.js       démarrage : connexion à la base, chargement du barème
│       ├── app.js          middlewares et routes
│       ├── seed.js         jeu de test (⚠ efface puis recrée les données)
│       ├── config/         db.js · bareme.js · s3.js · validation.js ($jsonSchema)
│       ├── models/         visiteur · fiche · typeFrais
│       ├── controllers/    auth · fiches · ocr · stats
│       ├── routes/         index · auth · fiches · stats · referentiel
│       ├── middlewares/    auth (requireAuth, requireRole) · errorHandler
│       ├── validators/     schemas.js (Zod)
│       ├── services/       stockage.js (S3 : envoi, lien signé)
│       └── utils/          AppError · asyncHandler
├── frontend/
│   ├── .env.example        VITE_API_URL
│   └── src/
│       ├── main.jsx        routeur et garde des pages privées
│       ├── services/       api.js (tous les appels réseau) · format.js
│       └── components/     Login · Layout · Liste · Detail · ScanRecu · NotFound
│                           ⚠ TableauBord · RecapTotal · AlerteCloture · Spinner
├── docs/                   cette documentation, les captures et la vidéo
└── livrables/              preuves de tests, collection Postman, captures du guide
```

---

## 4. Modèle de données

MongoDB est une base **orientée documents**. Une fiche est un document complet : ses lignes et son historique sont **embarqués** dedans, parce qu'on les lit et on les écrit toujours avec la fiche. Le visiteur et le barème sont **référencés**, parce qu'ils vivent indépendamment des fiches.

```mermaid
erDiagram
    VISITEUR ||--o{ FICHE : "possède"
    FICHE ||--o{ LIGNE_FORFAIT : "embarque"
    FICHE ||--o{ LIGNE_HORS_FORFAIT : "embarque"
    FICHE ||--o{ EVENEMENT : "historiqueEtats"
    TYPE_FRAIS ||--o{ LIGNE_FORFAIT : "tarif de codeType"

    VISITEUR {
        ObjectId _id
        string nom
        string prenom
        string email "unique, minuscules"
        string motDePasseHash "empreinte bcrypt"
        string role "visiteur | comptable"
        string ville
    }
    FICHE {
        ObjectId _id
        ObjectId visiteur "ref Visiteur"
        string mois "AAAA-MM"
        string etat "CR | CL | VA | MP | RB"
        number schemaVersion
        date createdAt
        date updatedAt
    }
    LIGNE_FORFAIT {
        string codeType "KM | EF | NUI | REP"
        number quantite ">= 0"
    }
    LIGNE_HORS_FORFAIT {
        ObjectId _id
        date date
        string libelle "100 caractères max"
        number montant ">= 0"
        string justificatif "clé S3 du reçu"
        string etat "EA | VA | RE"
    }
    EVENEMENT {
        string etat
        ObjectId par "ref Visiteur"
        date date
    }
    TYPE_FRAIS {
        string code "unique"
        string libelle
        number montant "euros par unité"
        string unite
        boolean actif
        date dateDebut
    }
```

### Règles gravées dans la base

| Règle | Comment |
|---|---|
| Une seule fiche par visiteur et par mois | index unique `{ visiteur: 1, mois: 1 }` → erreur E11000, renvoyée en **409** |
| Filtrer vite par état (liste « À valider ») | index `{ etat: 1 }` |
| Une fiche a toujours la bonne forme, même écrite sans passer par l'API | validateur `$jsonSchema` posé sur la collection `fiches` (`config/validation.js`) |
| Le total est toujours juste | champ **virtuel** `total`, calculé à chaque lecture et jamais stocké : forfait (quantité × tarif du barème) + frais hors forfait non refusés |
| Les tarifs sont des données, pas du code | collection `typesFrais`, chargée en mémoire au démarrage de l'API (`config/bareme.js`) |

### États

| Fiche | | Frais hors forfait | |
|---|---|---|---|
| `CR` | Créée : le visiteur saisit | `EA` | En attente (par défaut) |
| `CL` | Clôturée : envoyée au comptable | `VA` | Validé (à la validation de la fiche) |
| `VA` | Validée par le comptable | `RE` | Refusé : exclu du total |
| `MP` | Mise en paiement | | |
| `RB` | Remboursée | | |

---

## 5. L'API

Toutes les routes sont préfixées par `/api/v1`, sauf `/api/health`. Les réponses sont en JSON, et les erreurs prennent la forme `{ "error": "message" }`.

| Verbe | Route | Qui | Rôle | Erreurs possibles |
|---|---|---|---|---|
| POST | `/auth/login` | public (5 échecs / 15 min) | connexion → jeton JWT | 400 · 401 · 429 |
| GET | `/auth/me` | connecté | qui suis-je | 401 |
| GET | `/fiches` | connecté | visiteur : ses fiches · comptable : toutes · ⚠ `?etat=CL` | 400 · 401 |
| POST | `/fiches` | visiteur | créer la fiche d'un mois | 400 · 403 · 409 |
| GET | `/fiches/:id` | propriétaire ou comptable | lire une fiche | 400 · 403 · 404 |
| PUT | `/fiches/:id/forfait` | visiteur propriétaire, fiche CR | quantités forfaitisées | 400 · 403 · 404 · 409 |
| POST | `/fiches/:id/lignes` | visiteur propriétaire, fiche CR | ajouter un frais hors forfait | 400 · 403 · 404 · 409 |
| PUT | `/fiches/:id/cloturer` | visiteur propriétaire, fiche CR | CR → CL | 403 · 404 · 409 |
| PUT | `/fiches/:id/valider` | comptable, fiche CL | CL → VA | 403 · 404 · 409 |
| PUT | `/fiches/:id/lignes/:ligneId/etat` | comptable, fiche CL | ⚠ refuser (`RE`) ou rétablir (`EA`) un frais | 400 · 403 · 404 · 409 |
| POST | `/fiches/:id/analyse` | visiteur propriétaire, fiche CR | OCR d'un reçu : propose, n'enregistre rien | 400 · 403 · 404 · 409 · 503 |
| GET | `/fiches/:id/justificatif?cle=` | propriétaire ou comptable | lien signé S3 valable 5 min | 403 · 404 |
| GET | `/stats/par-type` | comptable | total remboursé par type de frais | 403 |
| GET | `/referentiel` | connecté | ⚠ barème actif | 401 |
| GET | `/api/health` | public | l'API répond | — |

Signification des codes : **400** donnée mal formée · **401** pas connecté ou jeton invalide · **403** connecté mais pas le droit · **404** introuvable · **409** action impossible dans l'état actuel (ou doublon) · **429** trop de tentatives · **503** stockage des reçus indisponible.

### Le scan d'un reçu

```mermaid
sequenceDiagram
    actor V as Visiteur
    participant F as Front React
    participant A as API Express
    participant S as Bucket S3
    V->>F: choisit la photo du ticket
    F->>A: POST /fiches/:id/analyse (multipart, champ « recu »)
    A->>A: vérifie rôle, propriété, état CR, type et taille du fichier
    A->>S: envoie l'image (clé unique)
    A->>A: OCR Tesseract : date, commerce, total TTC
    A-->>F: proposition + confiance + clé du reçu
    F-->>V: champs pré-remplis, modifiables
    V->>F: Confirmer
    F->>A: POST /fiches/:id/lignes (mêmes contrôles qu'une saisie manuelle)
    A-->>F: fiche à jour, total recalculé
```

« La machine propose, l'humain valide » : l'OCR peut se tromper, donc rien n'est enregistré sans confirmation.

---

## 6. Sécurité

| Menace | Parade | Où |
|---|---|---|
| Vol de mots de passe en base | empreinte **bcrypt** (coût 12), jamais le mot de passe | `controllers/auth.controller.js`, `seed.js` |
| Deviner un mot de passe (force brute) | 5 échecs par 15 min, puis 429 | `routes/auth.routes.js` |
| Deviner quels comptes existent | message d'erreur identique pour un e-mail ou un mot de passe faux | `controllers/auth.controller.js` |
| Usurper une identité | jeton **JWT** signé avec `JWT_SECRET`, expire au bout de 8 h | `middlewares/auth.js` |
| Un visiteur qui fait une action de comptable | `requireRole("comptable")` → 403 | `routes/fiches.routes.js` |
| Lire la fiche d'un autre en changeant l'id dans l'URL (IDOR) | contrôle du propriétaire dans chaque contrôleur → 403 | `controllers/fiches.controller.js` |
| Modifier une fiche déjà clôturée | contrôle de l'état → 409 | `controllers/fiches.controller.js` |
| Injection NoSQL (`{ "$gt": "" }` à la place d'un texte) | schémas **Zod** : type et forme vérifiés avant d'interroger la base → 400 | `validators/schemas.js` |
| Données incohérentes écrites hors de l'API | index unique et `$jsonSchema` dans la base | `models/fiche.model.js`, `config/validation.js` |
| Reçus accessibles à tous | bucket **privé** · lien **signé** de 5 min, donné après vérification des droits | `services/stockage.js` |
| Fichier piégé ou trop lourd | types JPEG, PNG et WebP seulement, 5 Mo au plus | `routes/fiches.routes.js` |
| Site tiers qui appelle l'API | **CORS** limité à l'adresse du front (`CLIENT_URL`) | `app.js` |
| En-têtes faibles, version du serveur affichée | **helmet**, `X-Powered-By` coupé | `app.js` |
| Secrets publiés sur GitHub | `.env` ignoré par Git, seul `.env.example` (sans valeur) est versionné | `.gitignore` |
| Erreur interne qui affiche une trace | gestionnaire d'erreurs central : message propre, pas de pile | `middlewares/errorHandler.js` |

Les boutons de l'interface suivent le rôle et l'état : c'est un **confort**. La vraie sécurité est dans l'API, qui refuse de toute façon ce qui n'est pas permis.

---

## 7. Installation

### Prérequis

Node.js 22, npm, un compte MongoDB Atlas (ou Docker Desktop pour la variante locale), et un bucket S3 pour les reçus.

### Variables d'environnement

Fichier `backend/.env`, à créer à partir de `backend/.env.example` et **jamais versionné** :

| Variable | Rôle |
|---|---|
| `MONGODB_URI` | chaîne de connexion à la base (Atlas, ou `mongodb://127.0.0.1:27018/gsb_applifrais` en local) |
| `JWT_SECRET` | clé de signature des jetons, longue et aléatoire |
| `PORT` | port de l'API (3000) |
| `CLIENT_URL` | adresse du front autorisée par CORS (`http://localhost:5173`) |
| `S3_REGION` · `S3_BUCKET` · `S3_KEY` · `S3_SECRET` | accès au bucket des reçus |
| `S3_ENDPOINT` | vide pour AWS ; à remplir pour Cloudflare R2 ou le S3 local (`http://127.0.0.1:9100`) |

Fichier `frontend/.env` : `VITE_API_URL=http://localhost:3000/api/v1`. Une variable `VITE_*` est publique : elle ne contient jamais de secret.

### Lancer avec Atlas

```bash
cp backend/.env.example backend/.env      # puis remplir les valeurs
cp frontend/.env.example frontend/.env
npm install && npm --prefix backend install && npm --prefix frontend install
npm run seed                              # ⚠ efface puis recrée les données de test
npm run dev                               # API sur :3000 et front sur :5173
```

Vérification : http://localhost:3000/api/health répond `{"status":"ok"}`.

### ⚠ Variante locale avec Docker

Pour travailler sans compte cloud, ou comme démo de secours si le réseau bloque Atlas :

```bash
docker compose up -d       # MongoDB (port 27018) et un S3 local (port 9100), bucket déjà créé
```

Puis mettre dans `backend/.env` les valeurs locales indiquées en bas de `backend/.env.example`, et lancer `npm run seed` puis `npm run dev`. Le code ne change pas : seul le `.env` change.

Les captures et la vidéo de cette documentation ont été faites avec cette variante.

### Comptes de test

Mot de passe `gsb123` pour tous les comptes.

| Compte | Rôle |
|---|---|
| `bunisset@gsb.fr` · `cottet@gsb.fr` · `tusseau@gsb.fr` | visiteurs |
| `lacombe@gsb.fr` · `nohann@gsb.fr` | comptables |

---

## 8. Tests et preuves

| Preuve | Contenu |
|---|---|
| [`livrables/preuves/tests-api.txt`](../livrables/preuves/tests-api.txt) | vérifications de l'API sur une vraie base : codes 200, 201, 400, 401, 403, 409 et 429 |
| [`livrables/preuves/tests-api-atlas.txt`](../livrables/preuves/tests-api-atlas.txt) | les mêmes tests sur MongoDB Atlas |
| [`livrables/preuves/tests-ocr.txt`](../livrables/preuves/tests-ocr.txt) | OCR d'un ticket, envoi au stockage S3 et lien signé |
| [`livrables/preuves/mongosh-livrables-2-1ter-index.txt`](../livrables/preuves/mongosh-livrables-2-1ter-index.txt) | erreurs E11000 et 121 dans mongosh, requêtes, `explain()` qui montre l'usage d'un index (IXSCAN) |
| [`livrables/postman/AppliFrais.postman_collection.json`](../livrables/postman/AppliFrais.postman_collection.json) | collection Postman de 16 requêtes avec leurs tests, rejouable avec Newman |
| [Guides avec captures](README.md) et [vidéo](video/demo-applifrais.webm) | le parcours complet, de bout en bout, dans l'interface |

Rejouer la collection Postman (API lancée et base remplie) :

```bash
npx newman run livrables/postman/AppliFrais.postman_collection.json
```

---

## 9. Écarts et ajouts par rapport au guide

Chacun est marqué `⚠` dans le code, avec la raison du choix.

| Ajout | Pourquoi |
|---|---|
| Refuser ou rétablir un frais hors forfait (états `EA`, `VA`, `RE`) | le comptable doit pouvoir écarter un frais non justifié sans refuser toute la fiche |
| Liste « À valider » (`GET /fiches?etat=CL`) | le comptable trouve tout de suite son travail ; même composant `Liste`, filtre fait par l'API |
| Tableau de bord du comptable | le guide écrit la route `/stats/par-type` mais pas d'écran pour l'afficher |
| Récapitulatif du calcul et route `/referentiel` | expliquer le total ; le total affiché reste celui de l'API |
| Rappel de la date limite | la règle GSB : clôturer avant le 10 du mois suivant |
| Menu selon le rôle, messages de confirmation, indicateur de chargement, palette verte | confort d'utilisation |
| Lecture de la ligne « TOTAL TTC » et du nom du commerce par l'OCR | plus fiable que de prendre le plus gros montant du ticket |
| Réponse 503 si le stockage est coupé | un message clair au lieu d'une erreur 500 |
| `docker-compose.yml` (MongoDB et S3 locaux) | tester sans compte cloud, et démo de secours |
| Dossier racine `gsb_applifrais` au lieu d'un sous-dossier `gsb-applifrais/` | le dépôt existait déjà à cet endroit |

---

## 10. Limites connues et pistes

- Les états **Mise en paiement** et **Remboursée** existent dans le modèle mais aucune action ne permet encore d'y passer.
- Le barème est chargé au démarrage de l'API : un changement de tarif en base demande de relancer l'API.
- L'OCR ne prétraite pas l'image (niveaux de gris, contraste) : sur une photo floue, la confiance baisse et l'écran affiche « à vérifier ».
- L'unité n'a pas de singulier dans le récapitulatif (« 1 nuits »).
- Le stockage S3 de démonstration est local (Docker). Brancher AWS S3 ou Cloudflare R2 ne demande que de changer les variables `S3_*`.
- Pas encore de déploiement en ligne (Render pour l'API et Netlify pour le front, prévus par le guide).
