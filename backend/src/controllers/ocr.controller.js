// L'OCR et les reçus (guide 7.6 et 7.7). « La machine propose, l'humain valide. »
const mongoose = require("mongoose");
const Tesseract = require("tesseract.js");
const Fiche = require("../models/fiche.model");
const { televerser, lienTemporaire } = require("../services/stockage");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

const enNombre = (s) => parseFloat(s.replace(/\s/g, "").replace(",", "."));

// le plus gros « xx,xx » du ticket = le total, en général
// ⚠ Amélioration (test sur un vrai ticket, 26/11) : on cherche d'abord la ligne « TOTAL TTC »
// (ou « TOTAL », « NET À PAYER »), en ignorant « SOUS-TOTAL ». Le maximum ne sert plus que de repli.
function extraireMontant(t) {
  for (const ligne of t.split("\n")) {
    if (/SOUS[\s-]*TOTAL/i.test(ligne)) continue;
    if (/TOTAL\s*TTC|NET\s*[AÀ]\s*PAYER|\bTOTAL\b/i.test(ligne)) {
      const m = ligne.match(/\d+(?:\s\d{3})*[.,]\d{2}/g);
      if (m) return enNombre(m[m.length - 1]); // le montant est en fin de ligne
    }
  }
  const m = t.match(/\d+[.,]\d{2}/g);
  return m ? Math.max(...m.map(enNombre)) : null;
}

// ⚠ Ajout : le nom du commerce = la 1re ligne qui contient un vrai mot (3 lettres ou plus).
// Tesseract ajoute souvent du « bruit » en bout de ligne (traits, =, |) : on ne garde que
// le début fait de lettres, d'espaces, d'apostrophes et de &.
function extraireCommerce(t) {
  for (const ligne of t.split("\n")) {
    const m = ligne.trim().match(/^[A-Za-zÀ-ÿ'&][A-Za-zÀ-ÿ'& .-]*/);
    if (m && /[A-Za-zÀ-ÿ]{3,}/.test(m[0])) return m[0].replace(/[\s.-]+$/, "").slice(0, 60);
  }
  return null;
}

// ⚠ Ajout (le guide 7.2 l'annonce, la maquette écran 5 l'affiche, mais le code n'est pas fourni) :
// première date JJ/MM/AAAA (ou JJ-MM-AAAA, JJ.MM.AA) trouvée → « AAAA-MM-JJ »
function extraireDate(t) {
  const m = t.match(/\b(\d{2})[/.-](\d{2})[/.-](\d{2}|\d{4})\b/);
  if (!m) return null;
  const annee = m[3].length === 2 ? "20" + m[3] : m[3];
  return `${annee}-${m[2]}-${m[1]}`;
}

// POST /fiches/:id/analyse — stocke la photo sur S3, PROPOSE un frais (n'enregistre rien)
exports.analyser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Identifiant invalide", 400);
  if (!req.file) throw new AppError("Aucune image reçue", 400);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche || String(fiche.visiteur) !== req.user.id) throw new AppError("Accès refusé", 403);
  if (fiche.etat !== "CR") throw new AppError("Fiche non modifiable", 409); // ⚠ ajout : garde d'état

  // 1. sur S3
  // ⚠ Ajout : si le stockage ne répond pas (ex. conteneur S3 local arrêté → ECONNREFUSED),
  // on répond 503 avec un message clair au lieu d'une « Erreur serveur » 500 muette.
  let cle;
  try {
    cle = await televerser(req.file.buffer, req.file.mimetype);
  } catch (err) {
    console.error("Stockage S3 indisponible :", err.code || err.name, err.message);
    throw new AppError("Stockage des reçus indisponible, réessaie plus tard", 503);
  }
  const { data } = await Tesseract.recognize(req.file.buffer, "fra"); // 2. OCR

  res.json({ // 3. proposer
    proposition: {
      montant: extraireMontant(data.text), date: extraireDate(data.text),
      libelle: extraireCommerce(data.text), // ⚠ ajout : nom du commerce, à corriger par l'humain
      justificatif: cle,
    },
    confiance: Math.round(data.confidence),
  });
});

// GET /fiches/:id/justificatif?cle=... → { url } (lien S3 temporaire)
exports.justificatif = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Identifiant invalide", 400);
  const fiche = await Fiche.findById(req.params.id);
  if (!fiche) throw new AppError("Fiche introuvable", 404);
  const aLeDroit = String(fiche.visiteur) === req.user.id || req.user.role === "comptable";
  if (!aLeDroit) throw new AppError("Accès refusé", 403);
  if (!req.query.cle || !fiche.lignesHorsForfait.some((l) => l.justificatif === req.query.cle))
    throw new AppError("Justificatif introuvable", 404); // la clé doit être SUR cette fiche
  res.json({ url: await lienTemporaire(req.query.cle) });
});
