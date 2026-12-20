import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MemberProtectedRoute } from "./components/common/ProtectedRoute";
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
            <Route path="/login" element={<UserLoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="/about"
              element={
                <MemberProtectedRoute>
                  <AboutPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/events"
              element={
                <MemberProtectedRoute>
                  <EventsPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <MemberProtectedRoute>
                  <AnnouncementsPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/speakers"
              element={
                <MemberProtectedRoute>
                  <SpeakersPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/team"
              element={
                <MemberProtectedRoute>
                  <TeamPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/collaborators"
              element={
                <MemberProtectedRoute>
                  <CollaboratorsPage />
                </MemberProtectedRoute>
              }
            />
            <Route
              path="/contact"
              element={
                <MemberProtectedRoute>
                  <ContactPage />
                </MemberProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </UniverseProvider>
  );
}

export default App;
