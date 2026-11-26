// Écran 5 — scanner un reçu (maquette écran 5, guide 7.1).
// ⚠ Composant NON écrit dans le guide (seulement nommé dans l'arbre des composants).
// Deux temps : /analyse PROPOSE (rien n'est enregistré), puis l'humain vérifie et
// « Confirmer » passe par /lignes — la même route que la saisie manuelle.
import { useState } from "react";
import { FichesAPI } from "../services/api";

const SEUIL_FIABLE = 70; // confiance tesseract (0-100) au-delà de laquelle on affiche « lecture fiable »

export default function ScanRecu({ ficheId, onConfirme }) {
  const [fichier, setFichier] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(null);
  const [proposition, setProposition] = useState(null); // { date, libelle, montant, justificatif }
  const [confiance, setConfiance] = useState(0);

  async function analyser(e) {
    e.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const r = await FichesAPI.analyser(ficheId, fichier); // POST /fiches/:id/analyse
      setConfiance(r.confiance);
      setProposition({
        date: r.proposition.date || "",
        libelle: r.proposition.libelle || "", // ⚠ ajout : nom du commerce lu sur le ticket
        montant: r.proposition.montant ?? "",
        justificatif: r.proposition.justificatif,
      });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnCours(false);
    }
  }

  async function confirmer(e) {
    e.preventDefault();
    if (await onConfirme(proposition)) { setProposition(null); setFichier(null); } // POST /fiches/:id/lignes
  }

  const fiable = confiance >= SEUIL_FIABLE;

  return (
    <div className="ocr">
      <h2>Scanner un reçu</h2>
      {erreur && <div className="banniere-erreur">{erreur}</div>}

      {!proposition ? (
        <form className="ligne-form" onSubmit={analyser}>
          <input type="file" accept="image/jpeg,image/png,image/webp" required
            onChange={(e) => setFichier(e.target.files[0] || null)} />
          <button disabled={!fichier || enCours}>{enCours ? "Lecture du reçu…" : "Analyser"}</button>
        </form>
      ) : (
        <form onSubmit={confirmer}>
          <p className="note">Vérifie les informations lues sur le ticket avant de confirmer.</p>
          <div className="ligne-form">
            <input type="date" value={proposition.date} required
              onChange={(e) => setProposition({ ...proposition, date: e.target.value })} />
            <input placeholder="libellé" value={proposition.libelle} required maxLength={100}
              onChange={(e) => setProposition({ ...proposition, libelle: e.target.value })} />
            <input type="number" min="0.01" step="0.01" value={proposition.montant} required
              onChange={(e) => setProposition({ ...proposition, montant: e.target.value })} />
          </div>
          <p className={fiable ? "sur" : "a-verifier"}>
            Montant : {fiable ? "lecture fiable" : "à vérifier"} (confiance {confiance} %)
            {!proposition.date && <> · Date : à vérifier</>}
          </p>
          <div className="actions-fiche">
            <button>Confirmer le frais</button>
            <button type="button" className="secondaire" onClick={() => setProposition(null)}>Annuler</button>
          </div>
        </form>
      )}
    </div>
  );
}
