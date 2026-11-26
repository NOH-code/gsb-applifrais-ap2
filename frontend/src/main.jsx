// Point d'entrée : le routeur et la garde d'accès (guide 6.4).
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getToken } from "./services/api";
import Login from "./components/Login";
import Layout from "./components/Layout";
import Liste from "./components/Liste";
import Detail from "./components/Detail";
import NotFound from "./components/NotFound";
import TableauBord from "./components/TableauBord"; // ⚠ ajout
import "./index.css";

// garde : pas de jeton → on renvoie au login (confort ; la vraie sécurité est l'API qui répond 401)
function Privee({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Privee><Layout /></Privee>}>
          <Route path="/" element={<Liste />} />
          <Route path="/fiches/:id" element={<Detail />} />
          {/* ⚠ ajouts (comptable) : même composant Liste filtré sur CL, et le tableau de bord */}
          <Route path="/a-valider" element={<Liste etat="CL" />} />
          <Route path="/tableau-de-bord" element={<TableauBord />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
