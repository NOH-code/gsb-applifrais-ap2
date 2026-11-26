# Livrables AP2 — brouillons

> **BROUILLONS.** Ils sont là pour t'aider, pas pour être rendus tels quels. Le jury E6 te demandera
> « pourquoi » à l'oral : reformule chaque réponse avec tes mots, et vérifie-la en la rejouant toi-même.

Légende : ✍ = texte à rédiger (brouillon fourni) · 📸 = capture que **toi seul** peux faire · 💻 = code fourni

| Livrable | Sujet | Type | Fichier |
|---|---|---|---|
| É | Relier l'écran 3 à l'API + croquis d'un 6ᵉ écran | ✍ + croquis à dessiner | [00-ecrans-et-decor.md](00-ecrans-et-decor.md) |
| 0 | Le trajet d'une donnée | ✍ | [00-ecrans-et-decor.md](00-ecrans-et-decor.md) |
| 1 | Justifier le modèle (4 phrases) | ✍ | [01-donnees.md](01-donnees.md) |
| 2 | Casser la règle exprès (2 erreurs) | 📸 à exécuter | [01-donnees.md](01-donnees.md) |
| 3 | Fiche de défense « modélisation » | ✍ | [01-donnees.md](01-donnees.md) |
| 1 ter | Dix requêtes mongosh | 💻 + résultats à noter | [01-donnees.md](01-donnees.md) |
| 4 | Le bon verbe, le bon code | ✍ | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 2 bis | L'API répond | 📸 | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 5 | Expliquer à un non-informaticien | ✍ | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 5 bis | Falsifier un jeton | 📸 + ✍ | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 4 ter | Connexion de bout en bout | 📸 | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 6 | Prouver l'étanchéité (2 × 403) | 📸 + ✍ | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 4 bis | Lire le code comme le jury | ✍ | [02-api-auth-droits.md](02-api-auth-droits.md) |
| 7 | Le tableau de bord (pipeline) | ✍ | [03-stats-et-front.md](03-stats-et-front.md) |
| 6 bis | Le total réactif (Addition) | 💻 + 📸 | [code/Addition.jsx](code/Addition.jsx) |
| 6 ter | Le total qui suit la saisie | 💻 + 📸 | [code/Saisie.jsx](code/Saisie.jsx) |
| 8 | Le trajet d'un clic « Valider » | ✍ | [03-stats-et-front.md](03-stats-et-front.md) |
| 6a | Le cas d'erreur à la connexion | 📸 + ✍ | [03-stats-et-front.md](03-stats-et-front.md) |
| 6b | Le même composant, deux rôles | 📸 annotées | [03-stats-et-front.md](03-stats-et-front.md) |
| 6c | Le parcours complet + script de démo | 📸 + ✍ | [03-stats-et-front.md](03-stats-et-front.md) |
| 9 | Données ou fichiers ? | ✍ | [04-recus-et-securite.md](04-recus-et-securite.md) |
| 10 | Mini-rapport de sécurité (3 risques) | ✍ | [04-recus-et-securite.md](04-recus-et-securite.md) |
| 10 bis | Rapport d'audit (4 attaques) | 📸 + ✍ | [04-recus-et-securite.md](04-recus-et-securite.md) |
| L | Fiche d'oral | ✍ | [05-oral-git-deploiement.md](05-oral-git-deploiement.md) |
| 12 bis | Historique Git | 📸 `git log --oneline --graph` | [05-oral-git-deploiement.md](05-oral-git-deploiement.md) |
| 13 | Appli en ligne (bonus) | à faire | [05-oral-git-deploiement.md](05-oral-git-deploiement.md) |

---

## Déjà fait les 12 et 13/11/2026

L'appli a tourné de bout en bout sur **MongoDB Atlas** (13/11/2026) et, avant, sur une base MongoDB 7 locale
(Docker, `docker-compose.yml`). Les reçus vont dans un stockage compatible S3 local. Les captures du dossier
`captures/` (01 à 14, 17) ont été refaites le 26/11/2026 sur Atlas, avec l'interface verte ; 18 à 21 montrent les
écrans ajoutés le 26/11 (⚠ hors guide). Les résultats sont réels, rien n'est inventé.

### Captures du front — `captures/`

| Fichier | Livrable |
|---|---|
| `01-6a-connexion-erreur.png` | 6a — message rouge « Identifiants invalides » |
| `02-6b-6c1-mes-fiches-bunisset.png` | 6b (visiteur) + 6c étape 1 |
| `03-6c2a-doublon-409.png` · `04-6c2b-fiche-juillet-creee.png` | 6c étape 2 (doublon 409, puis création) |
| `05-6c3-forfait-120km.png` | 6c étape 3 (total 74,40 €) |
| `06-6c4-hors-forfait-parking.png` | 6c étape 4 (total 82,40 €) |
| `07-7-ocr-proposition.png` · `08-7-ocr-frais-confirme.png` | chapitre 7 — OCR d'une photo de ticket : proposition (25,50 €, 24/11/2026, « LE BISTROT DU MARCHE », confiance 64 %) puis confirmation (total 107,90 €) |
| `09-6c5-fiche-cloturee.png` | 6c étape 5 |
| `10-6b-6c6-toutes-les-fiches-lacombe.png` | 6b (comptable) + 6c étape 6 |
| `11-6c7a-detail-comptable.png` · `12-6c7b-fiche-validee.png` | 6c étape 7 |
| `13-7-recu-lien-signe.png` | chapitre 7 — le reçu ouvert par le comptable via un lien signé (5 min) |
| `14-404-page-inconnue.png` | écran NotFound |
| `17-12bis-git-log-graph.png` | 12 bis — `git log --oneline --graph` (à refaire à la fin, après les derniers commits) |
| `18-ajout-a-valider.png` | ⚠ ajout — liste « À valider » du comptable (`GET /fiches?etat=CL`) |
| `19-ajout-refus-frais.png` | ⚠ ajout — refus d'un frais hors forfait et récapitulatif (333,50 → 310 €) |
| `20-ajout-tableau-de-bord.png` | ⚠ ajout — tableau de bord du comptable (stats par type) |
| `21-ajout-rappel-date-limite.png` | ⚠ ajout — rappel de la date limite sur une fiche Créée |
| `15-6bis-addition.png` · `16-6ter-saisie-112.png` | 6 bis (12 + 30 = 42) · 6 ter (100 km + 2 repas = 112,00 €) |

### Preuves texte — `preuves/`

- `tests-api-atlas.txt` / `tests-ocr-atlas.txt` : les mêmes tests rejoués sur **Atlas** — 23 OK, OCR OK.
- `tests-api.txt` : 23 vérifications de l'API (2 bis, 4 ter, 6, 10 bis, stats…) — **23 OK**.
- `tests-ocr.txt` : OCR + S3 + lien signé (propriétaire 200, comptable 200, autre visiteur 403).
- `mongosh-livrables-2-1ter-index.txt` : Livrable 2 (E11000, code 121), Livrable 1 ter (10 requêtes), `explain()`.

### Postman — `postman/AppliFrais.postman_collection.json`

Importe-la dans Postman (File → Import), lance l'API, et envoie les requêtes **dans l'ordre** : jetons et
id se rangent tout seuls, chaque requête a ses tests verts. Ça couvre 2 bis, 4 ter, 5 bis, 6 (a) et (b),
10 bis (4 attaques), les stats et, en 11 à 15, les ajouts du 26/11 (barème, à valider, refus d'un frais).
Vérifiée avec Newman le 26/11 : 16/16 tests OK.

### Exemple de reçu — `exemples/ticket-restaurant.png`

Ticket fictif (TOTAL TTC 22,00 · 12/06/2026) pour tester l'écran « Scanner un reçu ».
