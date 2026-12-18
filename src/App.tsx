import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { UniverseProvider } from "./context/UniverseContext";
import { AboutPage } from "./pages/AboutPage";
import { AdminPage } from "./pages/AdminPage";
import { AnnouncementsPage } from "./pages/AnnouncementsPage";
import { CollaboratorsPage } from "./pages/CollaboratorsPage";
import { ContactPage } from "./pages/ContactPage";
import { EventsPage } from "./pages/EventsPage";
import { HomePage } from "./pages/HomePage";
import { SpeakersPage } from "./pages/SpeakersPage";
import { TeamPage } from "./pages/TeamPage";
import { UserLoginPage } from "./pages/UserLoginPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <UniverseProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/speakers" element={<SpeakersPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/collaborators" element={<CollaboratorsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/login" element={<UserLoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </UniverseProvider>
  );
}

export default App;
