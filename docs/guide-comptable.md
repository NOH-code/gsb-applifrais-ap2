# Guide du comptable

Ce guide suit le travail du comptable sur la fiche que le visiteur vient de clôturer : la retrouver,
contrôler les frais et les reçus, refuser ce qui n'est pas justifié, valider, puis suivre les chiffres.
Les captures viennent du jeu de test (`npm run seed`), avec le compte `lacombe@gsb.fr` (mot de passe `gsb123`),
juste après le parcours du [guide du visiteur](guide-visiteur.md).

Les encadrés orange et leurs numéros renvoient aux explications sous chaque capture.
Le symbole ⚠ signale une fonction ajoutée en plus du guide du projet.

[← Guide du visiteur](guide-visiteur.md) · [Sommaire](README.md) · [Documentation technique →](documentation-technique.md)

---

## 1. Toutes les fiches

La connexion se fait sur le même écran que le visiteur. L'API lit le rôle dans le compte et l'écrit dans le jeton.

![Toutes les fiches](captures/c01-toutes-les-fiches.png)

1. ⚠ Le menu du comptable a trois entrées : **Toutes les fiches**, **À valider** et **Tableau de bord**.
2. La colonne **Visiteur** : contrairement au visiteur, le comptable voit les fiches de **tous** les visiteurs.
3. Une fiche **Clôturée** peut être validée directement depuis la liste avec **Valider**.

---

## 2. Les fiches à valider

![Fiches clôturées à valider](captures/c02-a-valider.png)

1. ⚠ Cette liste ne montre que les fiches **clôturées**. Elle appelle `GET /fiches?etat=CL`, et le filtre est fait par la base (index sur `etat`).
2. La fiche de novembre que Denis Bunisset vient de clôturer. **Ouvrir** affiche son détail.

---

## 3. Contrôler une fiche

![Fiche à contrôler](captures/c03-detail-a-juger.png)

1. ⚠ Chaque frais hors forfait a un bouton **Refuser**. On ne peut refuser un frais que sur une fiche **clôturée**.
2. Le récapitulatif détaille le calcul pour vérifier le total.
3. **Valider** fait passer la fiche de **Clôturée** à **Validée**.

Les champs sont en lecture seule : le comptable ne modifie pas la saisie du visiteur, il la juge.

### Ouvrir un reçu

Le lien **reçu** d'un frais ouvre la photo du ticket dans un nouvel onglet.

![Reçu ouvert par un lien signé](captures/c05-recu-lien-signe.png)

L'API vérifie d'abord que la personne a le droit de voir la fiche (le visiteur propriétaire ou un comptable). Elle renvoie ensuite un **lien signé** vers le stockage S3, valable **5 minutes** (`X-Amz-Expires=300`). Le bucket est privé : sans signature, ou une fois le lien expiré, le stockage refuse l'accès. Un reçu n'est donc jamais public.

---

## 4. Refuser un frais

Dans l'exemple, le parking n'a pas de justificatif : le comptable le refuse.

![Frais refusé](captures/c04-frais-refuse.png)

1. ⚠ Le frais est barré et marqué **Refusé** (état `RE`). **Rétablir** annule le refus et le remet **En attente** (`PUT /fiches/:id/lignes/:ligneId/etat`).
2. Le récapitulatif affiche à part le montant refusé, qui n'est pas remboursé.
3. Le total est recalculé par l'API : 379,90 € avant le refus, 361,40 € après.

---

## 5. Valider la fiche

![Fiche validée](captures/c06-fiche-validee.png)

1. La fiche passe à l'état **Validée** (`PUT /fiches/:id/valider`) : elle est prête pour la mise en paiement. Les frais hors forfait qui n'étaient pas refusés passent à l'état **Validé**.
2. Un message confirme la validation. L'opération est inscrite dans l'historique des états de la fiche (qui, quand).

Seul un comptable peut valider. Si un visiteur appelle cette route, l'API répond **403**. Si la fiche n'est pas clôturée, elle répond **409**.

---

## 6. Le tableau de bord

![Tableau de bord](captures/c07-tableau-de-bord.png)

1. ⚠ Le nombre de fiches dans chaque état.
2. Les fiches qui attendent une validation, avec un lien vers chacune.
3. Les **forfaits remboursés par type** (fiches validées et au-delà). Le calcul est fait par un **pipeline d'agrégation** MongoDB (`GET /stats/par-type`) : `$match` → `$unwind` → `$lookup` (jointure avec le barème) → `$group` → `$sort`.

---

## 7. Une adresse inconnue

![Page 404](captures/c08-page-404.png)

1. Toute adresse qui ne correspond à aucun écran affiche une page **404** avec un lien de retour, au lieu d'une page blanche.
