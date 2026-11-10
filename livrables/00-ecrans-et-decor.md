# Chapitres É et 0 — brouillons

## Livrable É — Relie l'écran à l'API

### Écran 3 (détail & saisie d'une fiche) : chaque bouton / champ → sa route

| Élément de l'écran | Verbe | Route | Effet |
|---|---|---|---|
| Ouverture de l'écran (chargement) | GET | `/api/v1/fiches/:id` | lit la fiche (propriétaire ou comptable, sinon 403) |
| Champs « Frais kilométrique / Repas / Nuitée / Forfait étape » + **Enregistrer** | PUT | `/api/v1/fiches/:id/forfait` | remplace les quantités ; le total est recalculé par le serveur |
| Champs date / libellé / montant + **+ Ajouter** | POST | `/api/v1/fiches/:id/lignes` | ajoute un frais hors forfait (201) |
| **Scanner un reçu** → Analyser | POST | `/api/v1/fiches/:id/analyse` | dépose la photo sur S3 + OCR → propose (n'enregistre rien) |
| **Confirmer le frais** (après OCR) | POST | `/api/v1/fiches/:id/lignes` | la même route que la saisie manuelle |
| Lien « reçu » sur une ligne | GET | `/api/v1/fiches/:id/justificatif?cle=…` | renvoie un lien signé S3 valable 5 min |
| **Clôturer la fiche** | PUT | `/api/v1/fiches/:id/cloturer` | CR → CL ; le visiteur ne peut plus modifier |
| **Valider** (vue comptable) | PUT | `/api/v1/fiches/:id/valider` | CL → VA ; réservé au comptable |

### Un 6ᵉ écran qui manque : « Tableau de bord du comptable »

✍ **À dessiner toi-même** (papier ou Excalidraw / Figma). Idée de contenu :
- un tableau « total remboursé par type de frais » → `GET /api/v1/stats/par-type` (existe déjà) ;
- un filtre par période → la même route, avec un paramètre `?depuis=2026-01` à ajouter ;
- un compteur « fiches clôturées en attente de validation » → `GET /api/v1/fiches` filtré sur `CL`
  (ou une route dédiée `GET /api/v1/stats/a-valider` qui ferait un `countDocuments({ etat: "CL" })`).

Autre idée possible : l'historique des états d'une fiche (qui a clôturé / validé, et quand) →
il n'y a **pas besoin de nouvelle route** : `GET /api/v1/fiches/:id` renvoie déjà `historiqueEtats`.

---

## Livrable 0 — Le trajet d'une donnée

**Action : « le visiteur consulte sa fiche de mai ».**

1. **React (navigateur, port 5173)** — le visiteur clique « Ouvrir » sur la ligne 2026-05. Le composant
   `Detail` appelle `FichesAPI.lire(id)`, qui envoie `GET /api/v1/fiches/:id` avec le jeton JWT dans
   l'en-tête `Authorization`.
2. **Express (serveur, port 3000)** — `requireAuth` vérifie la signature du jeton et identifie le
   visiteur ; le contrôleur `lire` vérifie que l'id est valide puis demande la fiche à la base.
3. **MongoDB Atlas (cloud)** — renvoie le document fiche (avec ses lignes embarquées) ; `populate`
   y rapproche le nom du visiteur référencé.
4. **Retour** — Express vérifie que la fiche appartient bien au visiteur (sinon 403), calcule le total
   (virtual) et renvoie le tout en JSON ; React range la fiche dans son état et l'écran se redessine.
