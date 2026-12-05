import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainPage from "./pages/MainPage";
import { NavBar } from "./components/NavBar/NavBar";
import { SpaceFlight } from "./components/Space/SpaceFlight";
import { AnimatedBackground } from "./components/Space/AnimatedBackground";

function App() {
  return (
    <>
      <NavBar />
      <SpaceFlight />
      <AnimatedBackground />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainPage />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
