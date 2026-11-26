// Un seul point d'entrée réseau (guide 6.2) : le jeton est collé ici, les erreurs gérées ici.
// Si l'URL de l'API change, on ne touche qu'à ce fichier (ou à VITE_API_URL).
const API_URL = import.meta.env.VITE_API_URL; // ex. http://localhost:3000/api/v1

// --- session : jeton + profil, rangés dans le navigateur ---
export function getToken() { return localStorage.getItem("token"); }
export function getVisiteur() {
  try { return JSON.parse(localStorage.getItem("visiteur")); } catch { return null; }
}
export function setSession(token, visiteur) {
  localStorage.setItem("token", token);
  localStorage.setItem("visiteur", JSON.stringify(visiteur));
}
export function logout() { localStorage.clear(); location.href = "/login"; }

// --- traitement commun d'une réponse ---
async function lireReponse(res, path) {
  // ⚠ Écart avec le guide : sur l'écran de connexion, un 401 veut dire « mauvais mot de passe »,
  // pas « session expirée ». Sans cette exception, la page se rechargeait et le message rouge
  // disparaissait (impossible de faire le Livrable 6a).
  if (res.status === 401 && path !== "/auth/login") { logout(); throw new Error("Session expirée"); }
  if (!res.ok) {
    const b = await res.json().catch(() => ({}));
    throw new Error(b.error || `Erreur ${res.status}`);
  }
  return res.json();
}

// --- appel générique : colle le jeton, centralise les erreurs ---
async function http(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });
  return lireReponse(res, path);
}

// ⚠ Ajout : l'envoi d'une photo (OCR) n'est pas du JSON mais un formulaire multipart.
// On ne fixe PAS Content-Type : le navigateur l'écrit lui-même avec la bonne « boundary ».
async function envoyerFichier(path, formData) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  return lireReponse(res, path);
}

// --- actions métier (chaque fonction = une route de l'API) ---
export const AuthAPI = {
  login: (email, password) =>
    http("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
};

export const FichesAPI = {
  // ⚠ etat facultatif : lister("CL") → GET /fiches?etat=CL (liste « à valider » du comptable)
  lister: (etat) => http(etat ? `/fiches?etat=${encodeURIComponent(etat)}` : "/fiches"),
  lire: (id) => http(`/fiches/${id}`),
  creer: (mois) => http("/fiches", { method: "POST", body: JSON.stringify({ mois }) }),
  majForfait: (id, lignesForfait) =>
    http(`/fiches/${id}/forfait`, { method: "PUT", body: JSON.stringify({ lignesForfait }) }),
  ajouterLigne: (id, ligne) =>
    http(`/fiches/${id}/lignes`, { method: "POST", body: JSON.stringify(ligne) }),
  cloturer: (id) => http(`/fiches/${id}/cloturer`, { method: "PUT" }),
  valider: (id) => http(`/fiches/${id}/valider`, { method: "PUT" }),
  // ⚠ ajout (app debug) : le comptable refuse ("RE") ou rétablit ("EA") un frais hors forfait
  changerEtatLigne: (id, ligneId, etat) =>
    http(`/fiches/${id}/lignes/${ligneId}/etat`, { method: "PUT", body: JSON.stringify({ etat }) }),
  // chapitre 7 — OCR et reçus
  analyser: (id, fichier) => {
    const fd = new FormData();
    fd.append("recu", fichier);
    return envoyerFichier(`/fiches/${id}/analyse`, fd);
  },
  justificatif: (id, cle) => http(`/fiches/${id}/justificatif?cle=${encodeURIComponent(cle)}`),
};

// ⚠ ajout (app debug) : le barème actif, lu en base, pour afficher le détail du calcul
export const ReferentielAPI = {
  lister: () => http("/referentiel"),
};

// guide 5.2 — la route existait côté API ; ⚠ l'écran « Tableau de bord » est un ajout
export const StatsAPI = {
  parType: () => http("/stats/par-type"),
};
