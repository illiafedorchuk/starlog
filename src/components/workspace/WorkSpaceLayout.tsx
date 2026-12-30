import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function WorkspaceLayout() {
  return (
    <>
      <Sidebar />
      <main className="star-workspace-main"><Outlet /></main>
      <div className="star-workspace-main"><Outlet /></div>
    </>
  );
}