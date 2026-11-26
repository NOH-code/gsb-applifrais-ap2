// ⚠ Composant hors guide, repris de l'app debug (AlerteCloture.jsx).
// Rappelle au visiteur la date limite de saisie : le 10 du mois qui suit celui de la fiche
// (règle du contexte GSB : les fiches sont clôturées en début de mois suivant).
// Ici c'est un RAPPEL seulement : aucune clôture automatique n'est programmée côté API.
import { useState } from "react";

export default function AlerteCloture({ mois }) {
  const [maintenant] = useState(() => Date.now()); // lu une fois au montage : rendu stable
  const [annee, m] = mois.split("-").map(Number);
  const limite = new Date(annee, m, 10); // mois JS commence à 0 → « m » = le mois suivant
  const jours = Math.ceil((limite - maintenant) / 86400000);
  const date = limite.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className={`alerte ${jours < 0 ? "alerte-depassee" : ""}`}>
      {jours < 0
        ? <>La date limite du <b>{date}</b> est dépassée : clôture ta fiche dès que possible.</>
        : <>Pense à saisir tous tes frais et à clôturer ta fiche avant le <b>{date}</b> ({jours} jour{jours > 1 ? "s" : ""}).</>}
    </div>
  );
}
