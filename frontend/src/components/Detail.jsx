// Écran 3 — détail, saisie et actions d'une fiche (guide 6.7 à 6.9, maquette écran 3).
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { FichesAPI, ReferentielAPI, getVisiteur } from "../services/api";
import { ETAT, ETAT_LIGNE, TYPES_FORFAIT, euros } from "../services/format";
import ScanRecu from "./ScanRecu";
// ⚠ ajouts inspirés de l'app debug
import AlerteCloture from "./AlerteCloture";
import RecapTotal from "./RecapTotal";
import Spinner from "./Spinner";

const LIGNE_VIDE = { date: "", libelle: "", montant: "" };

// quantités forfait de la fiche → { KM: 100, REP: 0, ... } pour les champs contrôlés
function quantitesDe(fiche) {
  const q = Object.fromEntries(TYPES_FORFAIT.map((t) => [t.code, 0]));
  for (const l of fiche.lignesForfait) q[l.codeType] = l.quantite;
  return q;
}

export default function Detail() {
  const { id } = useParams(); // l'id vient de l'URL /fiches/:id
  const [fiche, setFiche] = useState(null);
  const [quantites, setQuantites] = useState({});
  const [ligne, setLigne] = useState(LIGNE_VIDE);
  const [info, setInfo] = useState(null);
  const [succes, setSucces] = useState(null); // ⚠ ajout : confirmation en vert
  const [bareme, setBareme] = useState([]); // ⚠ ajout : tarifs lus en base (GET /referentiel)
  const role = getVisiteur()?.role;

  // on remplace la fiche affichée par la version renvoyée par l'API (total recalculé côté serveur)
  function afficher(f) { setFiche(f); setQuantites(quantitesDe(f)); }

  useEffect(() => {
    FichesAPI.lire(id).then(afficher).catch((e) => setInfo(e.message));
  }, [id]); // recharge si l'id change

  // ⚠ le barème ne change pas d'une fiche à l'autre : chargé une seule fois
  useEffect(() => {
    ReferentielAPI.lister().then(setBareme).catch(() => setBareme([]));
  }, []);

  // factorise toutes les actions : appel API → nouvelle fiche → l'écran se redessine
  // ⚠ ajout : « message » = texte de confirmation affiché si l'action réussit
  async function action(promesse, message) {
    setInfo(null); setSucces(null);
    try { afficher(await promesse()); if (message) setSucces(message); return true; }
    catch (err) { setInfo(err.message); return false; } // ex. 409 si mauvais état (guide 6.9)
  }

  async function enregistrerForfait(e) {
    e.preventDefault();
    const lignesForfait = TYPES_FORFAIT.map((t) => ({ codeType: t.code, quantite: Number(quantites[t.code]) || 0 }));
    await action(() => FichesAPI.majForfait(id, lignesForfait), "Frais forfaitisés enregistrés."); // PUT /fiches/:id/forfait
  }

  async function ajouter(e) {
    e.preventDefault();
    if (await action(() => FichesAPI.ajouterLigne(id, ligne), "Frais hors forfait ajouté.")) setLigne(LIGNE_VIDE); // POST /fiches/:id/lignes
  }

  // ⚠ ajout (app debug) : le comptable refuse un frais (RE) ou le rétablit (EA) avant de valider
  function changerEtatLigne(l, etat) {
    const msg = etat === "RE" ? `« ${l.libelle} » refusé : il sort du total.` : `« ${l.libelle} » rétabli.`;
    return action(() => FichesAPI.changerEtatLigne(id, l._id, etat), msg);
  }

  // chapitre 7 — ouvrir un reçu : l'API vérifie les droits puis renvoie un lien signé valable 5 min
  async function voirRecu(cle) {
    try { const { url } = await FichesAPI.justificatif(id, cle); window.open(url, "_blank", "noopener"); }
    catch (err) { setInfo(err.message); }
  }

  if (!fiche) return info ? <div className="banniere-erreur">{info}</div> : <Spinner label="Chargement de la fiche…" />;

  const modifiable = fiche.etat === "CR" && role === "visiteur";
  const jugeable = fiche.etat === "CL" && role === "comptable"; // ⚠ le comptable peut refuser un frais

  return (
    <div>
      <p><Link to="/">← Retour aux fiches</Link></p>
      <h1>Fiche {fiche.mois} — {fiche.visiteur?.prenom} {fiche.visiteur?.nom}</h1>
      <p>État : <span className={`etat etat-${fiche.etat}`}>{ETAT[fiche.etat]}</span> · Total : <b>{euros(fiche.total)}</b></p>
      {info && <div className="banniere-erreur">{info}</div>}
      {succes && <div className="banniere-succes">{succes}</div>}
      {modifiable && <AlerteCloture mois={fiche.mois} />}

      <div className="deux-colonnes">
        <section className="carte">
          <h2>Frais forfaitisés</h2>
          <form onSubmit={enregistrerForfait}>
            {TYPES_FORFAIT.map((t) => (
              <label key={t.code} className="forfait">
                <span>{t.libelle}</span>
                <input type="number" min="0" step="1" disabled={!modifiable}
                  value={quantites[t.code] ?? 0}
                  onChange={(e) => setQuantites({ ...quantites, [t.code]: e.target.value })} />
                <small>{t.unite}</small>
              </label>
            ))}
            {modifiable && <button>Enregistrer</button>}
          </form>
        </section>

        <section className="carte">
          <h2>Frais hors forfait</h2>
          {fiche.lignesHorsForfait.length === 0 ? <p className="note">Aucun frais hors forfait.</p> : (
            <ul className="lignes">
              {fiche.lignesHorsForfait.map((l) => (
                <li key={l._id} className={l.etat === "RE" ? "ligne-refusee" : undefined}>
                  <span>
                    {new Date(l.date).toLocaleDateString("fr-FR")} · {l.libelle}
                    {l.justificatif && <> · <a href="#" onClick={(e) => { e.preventDefault(); voirRecu(l.justificatif); }}>reçu</a></>}
                    {" "}<span className={`etat-ligne etat-ligne-${l.etat}`}>{ETAT_LIGNE[l.etat] ?? l.etat}</span>
                  </span>
                  <span className="ligne-droite">
                    <b>{euros(l.montant)}</b>
                    {jugeable && (l.etat === "RE"
                      ? <button className="petit secondaire" onClick={() => changerEtatLigne(l, "EA")}>Rétablir</button>
                      : <button className="petit danger" onClick={() => changerEtatLigne(l, "RE")}>Refuser</button>)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {modifiable && (
            <form className="ligne-form" onSubmit={ajouter}>
              <input type="date" value={ligne.date} required
                onChange={(e) => setLigne({ ...ligne, date: e.target.value })} />
              <input placeholder="libellé" value={ligne.libelle} required maxLength={100}
                onChange={(e) => setLigne({ ...ligne, libelle: e.target.value })} />
              <input type="number" placeholder="montant" min="0.01" step="0.01" value={ligne.montant} required
                onChange={(e) => setLigne({ ...ligne, montant: e.target.value })} />
              <button>+ Ajouter</button>
            </form>
          )}
          {modifiable && (
            <ScanRecu ficheId={id} onConfirme={(l) => action(() => FichesAPI.ajouterLigne(id, l), "Reçu ajouté.")} />
          )}
        </section>
      </div>

      {bareme.length > 0 && <RecapTotal fiche={fiche} bareme={bareme} />}

      {/* Les boutons suivent état + rôle : du CONFORT. La sécurité, c'est l'API (403 / 409). */}
      <div className="actions-fiche">
        {fiche.etat === "CR" && role === "visiteur" &&
          <button onClick={() => action(() => FichesAPI.cloturer(fiche._id), "Fiche clôturée : elle part chez le comptable.")}>Clôturer la fiche</button>}
        {fiche.etat === "CL" && role === "comptable" &&
          <button onClick={() => action(() => FichesAPI.valider(fiche._id), "Fiche validée.")}>Valider</button>}
      </div>
    </div>
  );
}
