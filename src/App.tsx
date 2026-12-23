import { BrowserRouter, Routes, Route } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import { NavBar } from "./components/NavBar/NavBar";
import { SpaceFlight } from "./components/Space/SpaceFlight";
import { AnimatedBackground } from "./components/Space/AnimatedBackground";
import AuthPage from "./pages/AuthPage";

function App() {
  return (
    <>
      <NavBar />
      <SpaceFlight />
      <AnimatedBackground />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage/>}/>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
