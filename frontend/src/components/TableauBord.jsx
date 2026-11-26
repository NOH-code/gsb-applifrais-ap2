// ⚠ Écran hors guide : le guide (5.2) écrit la route GET /stats/par-type mais pas d'écran pour
// l'afficher. Ici le comptable voit : le nombre de fiches par état, ce qui attend sa validation,
// et le total remboursé par type de frais (le pipeline d'agrégation du guide), en barres.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, StatsAPI } from "../services/api";
import { ETAT, euros } from "../services/format";
import Spinner from "./Spinner";

// « Mise en paiement » ne prend pas de s : un pluriel écrit à la main, pas un + "s"
const PLURIEL = { CR: "Créées", CL: "Clôturées", VA: "Validées", MP: "Mises en paiement", RB: "Remboursées" };

export default function TableauBord() {
  const [fiches, setFiches] = useState(null);
  const [parType, setParType] = useState([]);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    // les deux appels partent en même temps (Promise.all) : l'écran attend le plus lent, pas la somme
    Promise.all([FichesAPI.lister(), StatsAPI.parType()])
      .then(([f, s]) => { setFiches(f); setParType(s); })
      .catch((e) => setErreur(e.message));
  }, []);

  if (erreur) return <div className="banniere-erreur">{erreur}</div>;
  if (!fiches) return <Spinner label="Calcul des statistiques…" />;

  const compte = Object.fromEntries(Object.keys(ETAT).map((e) => [e, 0]));
  for (const f of fiches) compte[f.etat]++;
  const aValider = fiches.filter((f) => f.etat === "CL");
  const max = Math.max(1, ...parType.map((t) => t.total));
  const totalValide = parType.reduce((s, t) => s + t.total, 0);

  return (
    <div>
      <h1>Tableau de bord</h1>

      <div className="tuiles">
        {Object.entries(ETAT).map(([code, libelle]) => (
          <div key={code} className={`tuile tuile-${code}`}>
            <span className="tuile-nombre">{compte[code]}</span>
            <span className="tuile-libelle">{compte[code] > 1 ? PLURIEL[code] : libelle}</span>
          </div>
        ))}
      </div>

      <div className="deux-colonnes">
        <section className="carte">
          <h2>À valider</h2>
          {aValider.length === 0 ? <p className="note">Rien en attente.</p> : (
            <ul className="lignes">
              {aValider.map((f) => (
                <li key={f._id}>
                  <Link to={`/fiches/${f._id}`}>{f.visiteur?.prenom} {f.visiteur?.nom} · {f.mois}</Link>
                  <b>{euros(f.total)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="carte">
          <h2>Forfaits remboursés par type</h2>
          <p className="note">Fiches validées et au-delà · {euros(totalValide)} au total</p>
          {parType.length === 0 ? <p className="note">Aucune fiche validée.</p> : (
            <div className="barres">
              {parType.map((t) => (
                <div key={t._id} className="barre-stat">
                  <span>{t._id}</span>
                  <div className="barre-fond"><div className="barre-plein" style={{ width: `${(t.total / max) * 100}%` }} /></div>
                  <b>{euros(t.total)}</b>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
