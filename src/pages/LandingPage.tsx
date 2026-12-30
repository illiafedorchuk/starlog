import { WelcomeSection } from "../components/LandingPageCopmonents/WelcomeSection";
import { PlanetSection } from "../components/LandingPageCopmonents/PlanetSection";
import { PreviewPage } from "../components/LandingPageCopmonents/PreviewSection";
import { Footer } from "../components/LandingPageCopmonents/Footer";
import { InfoSection } from "../components/LandingPageCopmonents/InfoSection";
import { StartNow } from "../components/LandingPageCopmonents/StartNow";

export default function LandingPage() {

  return (
    <div className="relative">
      <WelcomeSection />
      <InfoSection />
      <PlanetSection />
      <PreviewPage/>
      <StartNow />
      <Footer />
    </div>
  );
}
