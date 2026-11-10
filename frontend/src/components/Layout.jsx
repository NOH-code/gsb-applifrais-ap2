// La coquille privée (guide 6.4 bis) : barre commune + emplacement de l'écran courant.
import { Outlet, Link } from "react-router-dom";
import { getVisiteur, logout } from "../services/api";

export default function Layout() {
  const v = getVisiteur();
  return (
    <>
      <header className="barre">
        <Link to="/" className="marque">GSB AppliFrais</Link>
        <span className="qui">{v?.prenom} {v?.nom} · {v?.role}</span>
        <button className="secondaire" onClick={logout}>Déconnexion</button>
      </header>
      <main><Outlet /></main>
    </>
  );
}
