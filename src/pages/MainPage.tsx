import "../styles/main-page.css";
import  Scene  from "../components/MainPageComponents/Scene";
import Sidebar from "../components/workspace/Sidebar";
import EntryComposer from "../components/MainPageComponents/EntryComposer";

export default function MainPage() {
  const handleEntrySubmit = (content: string) => {
    console.log("New entry:", content);
  };

  return (
    <main className="main-page">
      <Sidebar />
      <div className="main-workspace">
        <div className="scene-container">
          <Scene />
        </div>
        <div className="main-composer">
          <EntryComposer onSubmit={handleEntrySubmit} />
        </div>
      </div>
    </main>
  );
}
