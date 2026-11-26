// La coquille privée (guide 6.4 bis) : barre commune + emplacement de l'écran courant.
// ⚠ Ajout (repris du Header de l'app debug) : un menu qui dépend du rôle.
// C'est du confort : l'API refuse de toute façon (403) ce que le rôle n'a pas le droit de faire.
import { Outlet, Link, NavLink } from "react-router-dom";
import { getVisiteur, logout } from "../services/api";

export default function Layout() {
  const v = getVisiteur();
  const lien = ({ isActive }) => (isActive ? "actif" : undefined);
  return (
    <>
      <header className="barre">
        <Link to="/" className="marque">GSB AppliFrais</Link>
        <nav className="menu">
          {v?.role === "comptable" ? (
            <>
              <NavLink to="/" end className={lien}>Toutes les fiches</NavLink>
              <NavLink to="/a-valider" className={lien}>À valider</NavLink>
              <NavLink to="/tableau-de-bord" className={lien}>Tableau de bord</NavLink>
            </>
          ) : (
            <NavLink to="/" end className={lien}>Mes fiches</NavLink>
          )}
        </nav>
        <span className="qui">{v?.prenom} {v?.nom} · {v?.role}</span>
        <button className="secondaire" onClick={logout}>Déconnexion</button>
      </header>
      <main><Outlet /></main>
    </>
  );
}
