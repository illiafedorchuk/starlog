import { useEntriesContext } from "../contexts/EntriesContext";
import { WelcomeSection } from "../components/MainPageCopmonents/WelcomeSection";
import { PlanetSection } from "../components/MainPageCopmonents/PlanetSection";
import { PreviewPage } from "../components/MainPageCopmonents/PreviewPage";
import Border from "../components/Border";
import { Footer } from "../components/MainPageCopmonents/Footer";
import { InfoSection } from "../components/MainPageCopmonents/InfoSection";
import { StartNow } from "../components/MainPageCopmonents/StartNow";

export default function MainPage() {
  const { entries } = useEntriesContext();

  return (
    <div className="relative">
      <Border />
      <WelcomeSection />
      <InfoSection />
      <PlanetSection />
      <PreviewPage entries={entries} />
      <StartNow />
      <Footer />
    </div>
  );
}
