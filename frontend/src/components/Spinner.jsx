// ⚠ Composant hors guide, repris de l'app debug : un indicateur de chargement commun
// (au lieu d'un « Chargement… » en texte brut répété dans chaque écran).
export default function Spinner({ label = "Chargement…" }) {
  return (
    <p className="spinner" role="status">
      <span className="spinner-rond" aria-hidden="true" />
      {label}
    </p>
  );
}
