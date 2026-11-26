// Petits utilitaires d'affichage partagés par les écrans.

// Les codes d'état restent courts en base (guide 1.6) ; le libellé n'existe qu'à l'écran.
export const ETAT = {
  CR: "Créée", CL: "Clôturée", VA: "Validée", MP: "Mise en paiement", RB: "Remboursée",
};

// ⚠ Ajout (app debug) : état d'un frais hors forfait, jugé par le comptable
export const ETAT_LIGNE = { EA: "En attente", VA: "Validé", RE: "Refusé" };

// Libellés des frais forfaitisés (l'ordre de la maquette écran 3)
export const TYPES_FORFAIT = [
  { code: "KM", libelle: "Frais kilométrique", unite: "km" },
  { code: "REP", libelle: "Repas", unite: "repas" },
  { code: "NUI", libelle: "Nuitée", unite: "nuits" },
  { code: "EF", libelle: "Forfait étape", unite: "étapes" },
];

// 74.3 → « 74,30 € » (format français de la maquette)
export function euros(n) {
  return (n ?? 0).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}
