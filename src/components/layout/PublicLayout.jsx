import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useSidebar } from "../../context/SidebarContext";
import { Menu } from "lucide-react";
import { Link } from "react-router-dom";
import clsx from "clsx";

export default function PublicLayout() {
  const { isCollapsed, toggleMobile } = useSidebar();

  return (
    <div className="flex min-h-screen bg-gray-50/50">
      <Sidebar />

      <div className={clsx(
        "flex-1 flex flex-col transition-all duration-300 min-w-0",
        // On mobile: no margin (sidebar is drawer). On desktop: match rail width.
        isCollapsed ? "lg:ml-20" : "lg:ml-64"
      )}>
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex lg:hidden items-center gap-4 px-4 h-14 border-b bg-white/90 backdrop-blur-md">
          <button
            onClick={toggleMobile}
            className="p-2 hover:bg-gray-100 rounded-xl text-gray-600 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="font-extrabold text-xl tracking-tight text-primary">
            CampusInk
          </Link>
        </header>

        <main className="flex-1 w-full font-sans">
          <Outlet />
        </main>
        <footer className="border-t py-8 text-center text-xs text-muted-foreground bg-white">
          © 2026 CampusInk. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
