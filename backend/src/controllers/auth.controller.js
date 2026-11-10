// Le contrôleur d'authentification (guide 3.7).
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Visiteur = require("../models/visiteur.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { loginSchema } = require("../validators/schemas");

// POST /auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body); // ① valide le TYPE → bloque l'injection
  const v = await Visiteur.findOne({ email }); // ② cherche par email

  if (!v || !(await bcrypt.compare(password, v.motDePasseHash)))
    throw new AppError("Identifiants invalides", 401); // ③ même message dans les 2 cas

  const token = jwt.sign({ sub: String(v._id), role: v.role }, // ④ jeton signé : id + rôle, JAMAIS le mot de passe
    process.env.JWT_SECRET, { expiresIn: "8h" });

  res.json({ token, visiteur: { id: v._id, nom: v.nom, prenom: v.prenom, role: v.role } });
});

// GET /auth/me — qui suis-je ? (jeton → req.user)
exports.moi = async (req, res) => res.json(req.user);
