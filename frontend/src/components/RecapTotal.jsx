// ⚠ Composant hors guide, inspiré du RecapTotal de l'app debug.
// Détaille le calcul « quantité × tarif » + frais hors forfait retenus.
// Différence avec l'app debug : le TOTAL affiché reste celui de l'API (virtual « total »),
// la source unique ; ce composant ne fait qu'EXPLIQUER le calcul, avec le barème lu en base.
import { TYPES_FORFAIT, euros } from "../services/format";

export default function RecapTotal({ fiche, bareme }) {
  const tarif = Object.fromEntries(bareme.map((t) => [t.code, t.montant]));
  const lignes = TYPES_FORFAIT
    .map((t) => {
      const q = fiche.lignesForfait.find((l) => l.codeType === t.code)?.quantite ?? 0;
      return { ...t, q, prix: tarif[t.code] ?? 0, sousTotal: q * (tarif[t.code] ?? 0) };
    })
    .filter((l) => l.q > 0);
  const forfait = lignes.reduce((s, l) => s + l.sousTotal, 0);
  const retenus = fiche.lignesHorsForfait.filter((l) => l.etat !== "RE");
  const refuses = fiche.lignesHorsForfait.filter((l) => l.etat === "RE");
  const hors = retenus.reduce((s, l) => s + l.montant, 0);

  return (
    <section className="carte recap">
      <h2>Récapitulatif</h2>
      <table className="recap-table">
        <tbody>
          {lignes.map((l) => (
            <tr key={l.code}>
              <td>{l.libelle}</td>
              <td className="num doux">{l.q} {l.unite} × {euros(l.prix)}</td>
              <td className="num">{euros(l.sousTotal)}</td>
            </tr>
          ))}
          <tr className="sous-total"><td colSpan={2}>Total forfait</td><td className="num">{euros(forfait)}</td></tr>
          <tr className="sous-total">
            <td colSpan={2}>Hors forfait retenu ({retenus.length} frais)</td>
            <td className="num">{euros(hors)}</td>
          </tr>
          {refuses.length > 0 && (
            <tr className="refuse">
              <td colSpan={2}>Hors forfait refusé ({refuses.length} frais, non remboursé)</td>
              <td className="num">{euros(refuses.reduce((s, l) => s + l.montant, 0))}</td>
            </tr>
          )}
          <tr className="total"><td colSpan={2}>Total du mois</td><td className="num">{euros(fiche.total)}</td></tr>
        </tbody>
      </table>
    </section>
  );
}
