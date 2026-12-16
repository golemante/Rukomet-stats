import { BrowserRouter, Route, Routes } from "react-router-dom";
import TempHome from "./pages/TempHome";
import ShotEntryPage from "./pages/ShotEntryPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Faza 2 (Ante): ovdje dolaze popis utakmica i nova utakmica. */}
        <Route path="/" element={<TempHome />} />
        <Route path="/utakmica/:id" element={<ShotEntryPage />} />
      </Routes>
    </BrowserRouter>
  );
}
