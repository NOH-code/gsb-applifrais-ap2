# Documentation de GSB AppliFrais

| Document | Pour qui | Contenu |
|---|---|---|
| [Guide du visiteur](guide-visiteur.md) | utilisateur visiteur médical | connexion, création de la fiche, frais forfaitisés et hors forfait, scan d'un reçu, clôture (13 captures annotées) |
| [Guide du comptable](guide-comptable.md) | utilisateur comptable | fiches à valider, contrôle d'un reçu, refus d'un frais, validation, tableau de bord (8 captures annotées) |
| [Documentation technique](documentation-technique.md) | développeur, jury | architecture, modèle de données, routes de l'API, sécurité, installation, tests, écarts au guide |
| [Vidéo de démonstration](video/demo-applifrais.webm) | tout public | le parcours complet, du visiteur au comptable, en 2 min 12, sous-titré |

## La vidéo

[`video/demo-applifrais.webm`](video/demo-applifrais.webm) (WebM, 1280 × 800, 11 Mo, sans son) montre un mois complet :

| Temps | Étape |
|---|---|
| 0:00 | présentation de l'application et des deux rôles |
| ≈ 0:10 | le visiteur se connecte, crée la fiche de novembre, saisit le forfait et un frais hors forfait |
| ≈ 0:55 | il scanne un ticket de restaurant, vérifie la proposition de l'OCR, confirme, puis clôture |
| ≈ 1:20 | la comptable se connecte, ouvre la fiche à valider et le reçu (lien signé) |
| ≈ 1:40 | elle refuse le parking sans justificatif, valide la fiche, consulte le tableau de bord |

Elle s'ouvre dans Chrome, Edge, Firefox ou VLC. Elle sert aussi de **démo de secours** si l'application ne peut pas être lancée le jour de l'épreuve.

## Comment les captures ont été faites

Les captures et la vidéo ont été produites le 1er décembre 2026 avec un navigateur piloté par script (Playwright),
sur la variante locale (Docker) et le jeu de test (`npm run seed`) : chaque capture part des mêmes données.
Les annotations (encadrés, flèches, numéros) sont dessinées par-dessus la page au moment de la capture.

Les captures demandées par le guide du projet (numérotées comme ses livrables) restent dans
[`livrables/captures/`](../livrables/captures/).

[← Retour au README du projet](../README.md)
