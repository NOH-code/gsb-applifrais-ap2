// Livrable 6 ter — le total qui suit la saisie (guide 6.s, « lever l'état »).
// L'état (les lignes) vit chez le parent ; le total est une valeur DÉRIVÉE, jamais stockée.
// (Dans l'appli réelle, c'est le serveur qui calcule le total à partir de typesFrais.)
import { useState } from "react";

const BAREME = { KM: 0.62, EF: 110, NUI: 80, REP: 25 }; // mêmes valeurs que le barème serveur

export default function Saisie() {
  const [lignes, setLignes] = useState([
    { codeType: "KM", quantite: 0 },
    { codeType: "REP", quantite: 0 },
  ]);

  const total = lignes.reduce((s, l) => s + l.quantite * BAREME[l.codeType], 0); // recalculé à chaque rendu

  function changer(i, quantite) {
    setLignes(lignes.map((l, j) => (j === i ? { ...l, quantite } : l))); // une COPIE, jamais de mutation
  }

  return (
    <main>
      <h1>Saisie</h1>
      {lignes.map((l, i) => (
        <label key={l.codeType} style={{ display: "block", marginBottom: 8 }}>
          {l.codeType}{" "}
          <input type="number" min="0" value={l.quantite}
            onChange={(e) => changer(i, Number(e.target.value))} />
        </label>
      ))}
      <p>Total estimé : {total.toFixed(2)} €</p>
    </main>
  );
}
