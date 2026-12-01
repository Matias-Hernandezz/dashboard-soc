import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/layout/AppShell";
import { EvidenciaPage } from "@/pages/EvidenciaPage";
import { IncidentesPage } from "@/pages/IncidentesPage";
import { LoginPage } from "@/pages/LoginPage";
import { MitrePage } from "@/pages/MitrePage";
import { PresentacionPage } from "@/pages/PresentacionPage";
import { ResumenPage } from "@/pages/ResumenPage";
import { SaludPage } from "@/pages/SaludPage";
import { TrazasPage } from "@/pages/TrazasPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PresentacionPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="tablero" element={<AppShell />}>
            <Route index element={<ResumenPage />} />
            <Route path="incidentes" element={<IncidentesPage />} />
            <Route path="trazas" element={<TrazasPage />} />
            <Route path="mitre" element={<MitrePage />} />
            <Route path="salud" element={<SaludPage />} />
            <Route path="evidencia" element={<EvidenciaPage />} />
            <Route path="*" element={<Navigate to="/tablero" replace />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
