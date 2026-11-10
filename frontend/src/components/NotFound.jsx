// La route « attrape-tout » (guide 6.4, encadré « Et si… ») : pas de page blanche.
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main>
      <h1>404 — page introuvable</h1>
      <p><Link to="/">Retour à l'accueil</Link></p>
    </main>
  );
}
