import { Outlet, useLocation } from "react-router-dom";
import CosmicBackground, { type CosmicVariant } from "./СosmicBackground";

export function variantForPath(pathname: string): CosmicVariant {
  if (pathname === "/" || pathname === "/auth") return "hero";
  // Match whole path segments so /mainly is not treated as the dashboard.
  if (/^\/(?:main\/)?(?:profile|settings)(?:\/|$)/.test(pathname)) return "ambient";
  if (/^\/main(?:\/|$)/.test(pathname)) return "canvas";
  return "ambient";
}

// Mount once inside BrowserRouter, above the changing route content.
export default function CosmicLayout() {
  const { pathname } = useLocation();
  return (
    <div style={{ position: "relative", isolation: "isolate", minHeight: "100dvh" }}>
      <CosmicBackground variant={variantForPath(pathname)} />
      <Outlet />
    </div>
  );
}
