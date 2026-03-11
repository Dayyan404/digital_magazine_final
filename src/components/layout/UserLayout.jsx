import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import { useSidebar } from "../../context/SidebarContext";
import { Menu } from "lucide-react";
import { Link } from "react-router-dom";
import clsx from "clsx";

export default function UserLayout() {
  const { isCollapsed, toggleMobile } = useSidebar();

  return (
    <div className="flex min-h-screen bg-gray-50/50">
      <Sidebar />

      <main className={clsx(
        "flex-1 min-h-screen font-sans transition-all duration-300 min-w-0",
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

        <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
