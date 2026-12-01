# Documentation de GSB AppliFrais

| Document | Pour qui | Contenu |
|---|---|---|
| [Guide du visiteur](guide-visiteur.md) | utilisateur visiteur médical | connexion, création de la fiche, frais forfaitisés et hors forfait, scan d'un reçu, clôture (13 captures annotées) |
| [Guide du comptable](guide-comptable.md) | utilisateur comptable | fiches à valider, contrôle d'un reçu, refus d'un frais, validation, tableau de bord (8 captures annotées) |
| [Documentation technique](documentation-technique.md) | développeur, jury | architecture, modèle de données, routes de l'API, sécurité, installation, tests, écarts au guide |
| [Vidéo de démonstration](video/demo-applifrais.mp4) | tout public | le parcours complet, du visiteur au comptable, en 2 min 40, avec zooms, sous-titres et musique |

## La vidéo

[`video/demo-applifrais.mp4`](video/demo-applifrais.mp4) (MP4 H.264, 1920 × 1080, 2 min 40, 29 Mo) montre un mois complet.
La caméra zoome sur chaque fonction, un curseur montre les clics, et des sous-titres expliquent ce qui se passe
côté API. Des cartons séparent les parties.

| Temps (≈) | Étape |
|---|---|
| 0:00 | titre, puis les deux rôles |
| 0:10 | **Partie 1 · le visiteur** : connexion, liste de ses fiches, création de la fiche de novembre |
| 0:45 | frais forfaitisés et total recalculé par l'API, puis un frais hors forfait |
| 1:05 | scan d'un ticket de restaurant : proposition de l'OCR, confirmation, reçu rangé dans S3 |
| 1:20 | récapitulatif du calcul et clôture de la fiche |
| 1:30 | **Partie 2 · le comptable** : connexion, menu selon le rôle, liste « À valider » |
| 1:55 | ouverture du reçu par un lien signé de 5 minutes |
| 2:00 | refus du parking sans justificatif, puis validation de la fiche |
| 2:15 | tableau de bord : fiches par état, forfaits remboursés par type |
| 2:30 | récapitulatif de la sécurité, fin |

Elle se lit partout (lecteur Windows, VLC, navigateur, téléphone). Elle sert aussi de **démo de secours** si
l'application ne peut pas être lancée le jour de l'épreuve.

La musique d'ambiance est une composition originale, synthétisée par un script (aucun extrait d'une œuvre
existante) : il n'y a pas de question de droits d'auteur.

## Comment les captures ont été faites

Les captures et la vidéo ont été produites le 1er décembre 2026 avec un navigateur piloté par script (Playwright),
sur la variante locale (Docker) et le jeu de test (`npm run seed`) : chaque capture part des mêmes données.
La vidéo a ensuite été assemblée avec sa musique et encodée en MP4 avec ffmpeg.
Les annotations (encadrés, flèches, numéros) sont dessinées par-dessus la page au moment de la capture.

Les captures demandées par le guide du projet (numérotées comme ses livrables) restent dans
[`livrables/captures/`](../livrables/captures/).

[← Retour au README du projet](../README.md)
