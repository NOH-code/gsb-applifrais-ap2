// Écrans 2 et 4 — la liste des fiches (guide 6.6). UN composant, DEUX rendus selon le rôle.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETAT, euros } from "../services/format";

export default function Liste() {
  const [fiches, setFiches] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [mois, setMois] = useState("");
  const role = getVisiteur()?.role;

  // Étape 1 — charger les fiches au montage (GET /fiches)
  function charger() {
    return FichesAPI.lister()
      .then((data) => { setFiches(data); setErreur(null); })
      .catch((e) => setErreur(e.message))
      .finally(() => setChargement(false));
  }
  useEffect(() => { charger(); }, []); // [] = « une seule fois, au montage »

  // Étape 2 — créer une fiche (POST /fiches), puis recharger la liste
  async function creer(e) {
    e.preventDefault();
    try { await FichesAPI.creer(mois); setMois(""); charger(); }
    catch (err) { setErreur(err.message); } // ex. 409 doublon du mois
  }

  // Maquette écran 4 : le comptable valide directement depuis la liste
  async function valider(id) {
    try { await FichesAPI.valider(id); charger(); }
    catch (err) { setErreur(err.message); }
  }

  // Étape 3 — l'affichage, piloté par le rôle
  return (
    <div>
      <h1>{role === "comptable" ? "Toutes les fiches" : "Mes fiches"}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      {role === "visiteur" && (
        <form className="ligne-form" onSubmit={creer}>
          <input type="month" value={mois} onChange={(e) => setMois(e.target.value)} required />
          <button>Nouvelle fiche</button>
        </form>
      )}

      {chargement ? <p>Chargement…</p> : fiches.length === 0 ? (
        <p>Aucune fiche pour l'instant.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Mois</th>
              {role === "comptable" && <th>Visiteur</th>}
              <th>État</th><th className="num">Total</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {fiches.map((f) => (
              <tr key={f._id}>
                <td>{f.mois}</td>
                {role === "comptable" && <td>{f.visiteur?.prenom} {f.visiteur?.nom}</td>}
                <td><span className={`etat etat-${f.etat}`}>{ETAT[f.etat]}</span></td>
                <td className="num">{euros(f.total)}</td>
                <td className="actions">
                  <Link to={`/fiches/${f._id}`}>Ouvrir</Link>
                  {role === "comptable" && f.etat === "CL" &&
                    <button onClick={() => valider(f._id)}>Valider</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {role === "visiteur" && <p className="note">Tu ne vois que tes fiches : c'est l'API qui filtre, côté serveur.</p>}
    </div>
  );
}
