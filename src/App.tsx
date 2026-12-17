import { BrowserRouter, Route, Routes } from "react-router-dom";
import MatchListPage from "./pages/MatchListPage";
import MatchFormPage from "./pages/MatchFormPage";
import ShotEntryPage from "./pages/ShotEntryPage";
import AnalysisPage from "./pages/AnalysisPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MatchListPage />} />
        <Route path="/nova" element={<MatchFormPage />} />
        <Route path="/utakmica/:id" element={<ShotEntryPage />} />
        <Route path="/utakmica/:id/uredi" element={<MatchFormPage />} />
        <Route path="/utakmica/:id/analiza" element={<AnalysisPage />} />
      </Routes>
    </BrowserRouter>
  );
}
