import { WelcomeSection } from "../components/MainPageCopmonents/WelcomeSection";
import { PlanetSection } from "../components/MainPageCopmonents/PlanetSection";
import { PreviewPage } from "../components/MainPageCopmonents/PreviewPage";
import { Footer } from "../components/MainPageCopmonents/Footer";
import { InfoSection } from "../components/MainPageCopmonents/InfoSection";
import { StartNow } from "../components/MainPageCopmonents/StartNow";

export default function MainPage() {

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
