import { useEffect, useRef } from "react";
import { NavLink } from "react-router-dom";
import {
  CalendarDays, Compass, LayoutDashboard, Menu, NotebookText,
  Shapes, Settings, X,
} from "lucide-react";
import "../../styles/sidebar.css";

const navigation = [
  { path: "/main", label: "Overview", icon: LayoutDashboard, end: true },
  { path: "/main/journal", label: "My Journal", icon: NotebookText },
  { path: "/main/discover", label: "Discover", icon: Compass },
  { path: "/main/calendar", label: "Calendar", icon: CalendarDays },
  { path: "/main/collections", label: "Collections", icon: Shapes },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="star-sidebar-content">
      <NavLink to="/main" end onClick={onNavigate} className="star-sidebar-brand" aria-label="Starlog home">
        <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 2 L19.5 12.5 L30 16 L19.5 19.5 L16 30 L12.5 19.5 L2 16 L12.5 12.5 Z" fill="currentColor" />
        </svg>
        <span>STARLOG</span>
      </NavLink>
      <div className="star-sidebar-main">
        <p className="star-sidebar-heading">Workspace</p>
        <nav className="star-sidebar-nav" aria-label="Workspace">
          {navigation.map(({ path, label, icon: Icon, end }) => (
            <NavLink key={path} to={path} end={end} onClick={onNavigate}
              className={({ isActive }) => `star-sidebar-link${isActive ? " is-active" : ""}`}>
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="star-sidebar-footer">
        <div className="star-sidebar-quote">
          <span aria-hidden="true">✧</span>
          <p>Every thought is a star in your universe.</p>
        </div>
        <NavLink to="/main/settings" onClick={onNavigate}
          className={({ isActive }) => `star-sidebar-link${isActive ? " is-active" : ""}`}>
          <Settings size={19} aria-hidden="true" />
          <span>Settings</span>
        </NavLink>
        <div className="star-sidebar-profile">
          <span className="star-sidebar-avatar" aria-hidden="true">U</span>
          <div><strong>Your account</strong><small>Explorer</small></div>
        </div>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = () => {
      if (desktop.matches && dialog.current?.open) dialog.current.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  const close = () => dialog.current?.close();

  return (
    <>
      <aside className="star-sidebar"><SidebarContent /></aside>
      <button ref={toggle} type="button" className="star-sidebar-toggle"
        aria-label="Open workspace navigation" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        <Menu size={22} aria-hidden="true" />
      </button>
      <dialog ref={dialog} className="star-sidebar-dialog" aria-label="Workspace navigation"
        onClose={() => {
          if (window.matchMedia("(max-width: 767px)").matches) toggle.current?.focus();
        }}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div className="star-sidebar-drawer">
          <button type="button" className="star-sidebar-close" onClick={close}
            aria-label="Close navigation" autoFocus>
            <X size={20} aria-hidden="true" />
          </button>
          <SidebarContent onNavigate={close} />
        </div>
      </dialog>
    </>
  );
}
