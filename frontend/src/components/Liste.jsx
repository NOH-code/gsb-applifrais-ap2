// Écrans 2 et 4 — la liste des fiches (guide 6.6). UN composant, DEUX rendus selon le rôle.
// ⚠ Ajout : la prop « etat » (ex. "CL") filtre côté API → l'écran « À valider » du comptable,
// repris de la page ComptablePage de l'app debug, sans écrire un 2ᵉ composant.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FichesAPI, getVisiteur } from "../services/api";
import { ETAT, euros } from "../services/format";
import Spinner from "./Spinner";

export default function Liste({ etat }) {
  const [fiches, setFiches] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);
  const [succes, setSucces] = useState(null); // ⚠ ajout : message vert après une validation
  const [mois, setMois] = useState("");
  const role = getVisiteur()?.role;

  // Étape 1 — charger les fiches au montage (GET /fiches, ou /fiches?etat=CL)
  // useCallback : « charger » ne change que si « etat » change → l'effet se relance à ce moment-là
  const charger = useCallback(() => FichesAPI.lister(etat)
    .then((data) => { setFiches(data); setErreur(null); })
    .catch((e) => setErreur(e.message))
    .finally(() => setChargement(false)), [etat]);
  useEffect(() => { charger(); }, [charger]); // recharge si on passe de « toutes » à « à valider »

  // Étape 2 — créer une fiche (POST /fiches), puis recharger la liste
  async function creer(e) {
    e.preventDefault();
    try { await FichesAPI.creer(mois); setMois(""); charger(); }
    catch (err) { setErreur(err.message); } // ex. 409 doublon du mois
  }

  // Maquette écran 4 : le comptable valide directement depuis la liste
  async function valider(id) {
    setSucces(null);
    try {
      const f = await FichesAPI.valider(id);
      setSucces(`Fiche ${f.mois} de ${f.visiteur?.prenom} ${f.visiteur?.nom} validée : ${euros(f.total)} à rembourser.`);
      charger();
    } catch (err) { setErreur(err.message); }
  }

  const titre = etat === "CL" ? "Fiches clôturées à valider"
    : role === "comptable" ? "Toutes les fiches" : "Mes fiches";

  // Étape 3 — l'affichage, piloté par le rôle
  return (
    <div>
      <h1>{titre}</h1>
      {erreur && <div className="banniere-erreur">{erreur}</div>}
      {succes && <div className="banniere-succes">{succes}</div>}

      {role === "visiteur" && (
        <form className="ligne-form" onSubmit={creer}>
          <input type="month" value={mois} onChange={(e) => setMois(e.target.value)} required />
          <button>Nouvelle fiche</button>
        </form>
      )}

      {chargement ? <Spinner label="Chargement des fiches…" /> : fiches.length === 0 ? (
        <p className="vide">{etat === "CL" ? "Aucune fiche en attente de validation." : "Aucune fiche pour l'instant."}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Mois</th>
              {role === "comptable" && <th>Visiteur</th>}
              <th>État</th>
              <th className="num">Frais hors forfait</th>
              <th className="num">Total</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {fiches.map((f) => (
              <tr key={f._id}>
                <td>{f.mois}</td>
                {role === "comptable" && <td>{f.visiteur?.prenom} {f.visiteur?.nom}</td>}
                <td><span className={`etat etat-${f.etat}`}>{ETAT[f.etat]}</span></td>
                <td className="num">{f.lignesHorsForfait.length}</td>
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
