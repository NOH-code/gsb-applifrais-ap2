// Écran 1 — la connexion (guide 6.5, maquette écran 1).
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthAPI, setSession } from "../services/api";

export default function Login() {
  // Étape 1 — l'état du formulaire (pré-rempli avec Bunisset pour aller vite en démo)
  const [email, setEmail] = useState("bunisset@gsb.fr");
  const [password, setPassword] = useState("gsb123");
  const [erreur, setErreur] = useState(null);
  const [enCours, setEnCours] = useState(false); // évite le double-clic (guide 6.l)
  const nav = useNavigate();

  // Étape 2 — la soumission
  async function soumettre(e) {
    e.preventDefault(); // empêche le rechargement de page par défaut
    setErreur(null);
    setEnCours(true);
    try {
      const { token, visiteur } = await AuthAPI.login(email, password);
      setSession(token, visiteur); // range le jeton AVANT de rediriger
      nav("/"); // → « Mes fiches »
    } catch (err) {
      setErreur(err.message); // ex. « Identifiants invalides » (401)
    } finally {
      setEnCours(false);
    }
  }

  // Étape 3 — l'affichage
  return (
    <form className="login" onSubmit={soumettre}>
      <h1>GSB AppliFrais</h1>
      <label>Email
        <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
      </label>
      <label>Mot de passe
        <input type="password" value={password} autoComplete="current-password"
          onChange={(e) => setPassword(e.target.value)} />
      </label>
      {erreur && <p className="erreur">{erreur}</p>}
      <button disabled={enCours}>{enCours ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
