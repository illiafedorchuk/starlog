import { BrowserRouter, Routes, Route, useMatch } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import MainPage from "./pages/MainPage";

import { NavBar } from "./components/workspace/NavBar";
import WorkspaceLayout from "./components/workspace/WorkSpaceLayout";
import CosmicBackground from "./components/SpaceComponents/СosmicBackground";

function AppRoutes() {
  const inWorkspace = useMatch("/main/*");
  const hero = useMatch("/") || useMatch("/auth");
  const settings = useMatch("/main/settings");

  const variant = hero
    ? "hero"
    : settings
      ? "ambient"
      : inWorkspace
        ? "canvas"
        : "ambient";

  return (
    <div
      style={{
        position: "relative",
        isolation: "isolate",
        minHeight: "100dvh",
        backgroundColor: "#04070F",
      }}
    >
      <CosmicBackground variant={variant} />

      {!inWorkspace && <NavBar />}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<AuthPage />} />

        <Route path="/main" element={<WorkspaceLayout />}>
          <Route index element={<MainPage />} />
          <Route path="journal" element={<h1>My Journal</h1>} />
          <Route path="discover" element={<h1>Discover</h1>} />
          <Route path="calendar" element={<h1>Calendar</h1>} />
          <Route path="collections" element={<h1>Collections</h1>} />
          <Route path="settings" element={<h1>Settings</h1>} />
        </Route>
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}