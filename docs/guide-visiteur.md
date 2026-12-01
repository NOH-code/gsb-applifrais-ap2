# Guide du visiteur médical

Ce guide suit le parcours d'un visiteur sur un mois complet : se connecter, créer sa fiche, saisir ses frais,
scanner un reçu, puis clôturer. Les captures viennent du jeu de test (`npm run seed`), avec le compte
`bunisset@gsb.fr` (mot de passe `gsb123`).

Les encadrés orange et leurs numéros renvoient aux explications sous chaque capture.
Le symbole ⚠ signale une fonction ajoutée en plus du guide du projet.

[← Sommaire de la documentation](README.md) · [Guide du comptable →](guide-comptable.md)

---

## 1. Se connecter

![Écran de connexion](captures/v01-connexion.png)

1. Adresse e-mail du compte.
2. Mot de passe. L'API le compare à l'empreinte **bcrypt** stockée en base : le mot de passe lui-même n'est jamais enregistré.
3. **Se connecter** envoie `POST /api/v1/auth/login`. L'API renvoie un **jeton JWT** valable 8 heures, que le navigateur joint ensuite à chaque appel.

### Erreur de connexion

![Identifiants invalides](captures/v02-connexion-erreur.png)

1. Avec un mauvais mot de passe, l'API répond **401** avec un message volontairement vague : elle ne dit pas si c'est l'e-mail ou le mot de passe qui est faux, pour ne pas aider un attaquant à deviner les comptes.
2. Après **5 échecs en 15 minutes**, la connexion est bloquée (réponse **429**) : c'est la protection contre les attaques par force brute.

---

## 2. La liste de mes fiches

![Mes fiches](captures/v03-mes-fiches.png)

1. Le menu dépend du rôle : un visiteur n'a qu'une entrée, « Mes fiches ».
2. Le nom et le rôle de la personne connectée. **Déconnexion** efface le jeton du navigateur.
3. Pour créer la fiche d'un mois, on choisit le mois puis **Nouvelle fiche** (`POST /fiches`).
4. L'état de chaque fiche : **Créée** (en saisie), **Clôturée** (envoyée au comptable), **Validée**, **Mise en paiement**, **Remboursée**.
5. **Ouvrir** affiche le détail de la fiche.

Le visiteur ne voit que **ses** fiches : le tri est fait par l'API, d'après le jeton, et non par l'écran.

### Une seule fiche par mois

![Doublon refusé](captures/v04-fiche-doublon.png)

1. Une fiche existe déjà pour juin 2026 : l'API répond **409 Conflit**. La règle « une fiche par visiteur et par mois » est garantie par un **index unique** dans MongoDB, donc même un appel direct à l'API ne peut pas créer de doublon.

### Fiche créée

![Fiche de novembre créée](captures/v05-fiche-creee.png)

1. La fiche de novembre 2026 apparaît à l'état **Créée**, avec un total de 0 €.

---

## 3. Le détail d'une fiche

![Détail d'une fiche vide](captures/v06-detail-fiche.png)

1. Le mois et le visiteur de la fiche.
2. ⚠ Un rappel de la **date limite** : il faut clôturer avant le 10 du mois suivant.
3. Les **frais forfaitisés** : on saisit des quantités (kilomètres, repas, nuitées, étapes). Le prix unitaire n'est pas dans le code mais dans le **barème en base** (collection `typesFrais`).
4. Les **frais hors forfait** : date, libellé et montant.
5. **Scanner un reçu** : l'OCR lit une photo de ticket et propose les valeurs.
6. **Clôturer la fiche** l'envoie au comptable.

---

## 4. Saisir les frais forfaitisés

![Forfait enregistré](captures/v07-forfait-enregistre.png)

1. Exemple : 120 km, 3 repas, 1 nuitée et 1 forfait étape, puis **Enregistrer** (`PUT /fiches/:id/forfait`).
2. Un message vert confirme l'enregistrement.
3. Le **total** est recalculé **par l'API** à chaque lecture (champ virtuel `total` du modèle). Le navigateur ne fait que l'afficher : on ne peut pas tricher en modifiant la page.

Barème du jeu de test : 0,62 €/km · 25 € le repas · 80 € la nuitée · 110 € le forfait étape.

---

## 5. Ajouter un frais hors forfait

![Saisie d'un frais hors forfait](captures/v08a-saisie-hors-forfait.png)

1. La date, un libellé (100 caractères au plus) et un montant supérieur à 0. Ces règles sont vérifiées à l'écran **et** par l'API (schémas **Zod**) : un appel direct mal formé reçoit une erreur **400**.

![Frais hors forfait ajouté](captures/v08b-hors-forfait-ajoute.png)

1. Le frais est ajouté avec l'état ⚠ **En attente** : c'est le comptable qui le retiendra ou le refusera.

---

## 6. Scanner un reçu (OCR)

On choisit la photo d'un ticket (JPEG, PNG ou WebP, 5 Mo au plus) puis **Analyser**.

![Proposition lue sur le ticket](captures/v09-scan-proposition.png)

1. La **date**, le **nom du commerce** et le **total TTC** sont lus sur le ticket par Tesseract (`POST /fiches/:id/analyse`). Tous les champs restent modifiables.
2. Le **niveau de confiance** de la lecture : au-dessus de 70 %, la lecture est jugée fiable ; en dessous, l'écran affiche « à vérifier ».
3. L'analyse **n'enregistre rien**. Il faut confirmer, et la confirmation passe par la même route que la saisie manuelle (`POST /fiches/:id/lignes`), avec les mêmes contrôles. **Annuler** abandonne la proposition.

![Reçu confirmé](captures/v10-recu-confirme.png)

1. Le frais est ajouté avec un lien **reçu**. La photo est rangée dans un **bucket S3 privé** : la base ne garde que sa clé, jamais l'image.

---

## 7. Le récapitulatif

![Récapitulatif du calcul](captures/v11-recapitulatif.png)

1. ⚠ Le détail du calcul : quantité × tarif du barème, pour chaque type de frais.
2. Le total des frais hors forfait retenus (un frais refusé par le comptable en est exclu).
3. Le total du mois, qui est celui calculé par l'API.

---

## 8. Clôturer la fiche

![Fiche clôturée](captures/v12-fiche-cloturee.png)

1. La fiche passe à l'état **Clôturée** (`PUT /fiches/:id/cloturer`).
2. Le message confirme qu'elle part chez le comptable.
3. Les champs sont grisés et les boutons ont disparu. Ce n'est pas la seule protection : si on essaie quand même de modifier la fiche par l'API, elle répond **409** car la fiche n'est plus à l'état « Créée ».

---

## Résumé du cycle de vie d'une fiche

```mermaid
stateDiagram-v2
    [*] --> CR : le visiteur crée la fiche
    CR --> CR : il saisit ses frais
    CR --> CL : il clôture
    CL --> VA : le comptable valide
    VA --> MP : mise en paiement
    MP --> RB : remboursée
```

Les états **MP** et **RB** existent dans le modèle de données et dans le jeu de test. L'application ne propose pas encore d'action pour y passer.
