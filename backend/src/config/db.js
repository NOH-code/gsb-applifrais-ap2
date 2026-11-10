// La connexion à MongoDB Atlas (guide 2.5) : pas de base, pas d'API.
const mongoose = require("mongoose");

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connecté");
}

module.exports = connectDB;
