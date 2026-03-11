import { Outlet, Link, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, LogOut, ChevronLeft, Menu, Users, BookOpen } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSidebar } from "../../context/SidebarContext";
import clsx from "clsx";

export default function AdminLayout() {
  const { signOut } = useAuth();
  const { isCollapsed, toggleSidebar, isMobileOpen, toggleMobile, closeMobile } = useSidebar();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path
      ? "bg-primary/10 text-primary shadow-sm ring-1 ring-primary/10"
      : "text-muted-foreground hover:bg-secondary/50";
  };

  return (
    <div className="min-h-screen flex bg-gray-50/50">
      {/* Mobile overlay */}
      <div
        className={clsx(
          "fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity duration-300",
          isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={closeMobile}
      />

      {/* Sidebar */}
      <aside className={clsx(
        "border-r bg-white flex flex-col fixed h-screen z-50 top-0 left-0 transition-all duration-300",
        // Desktop: always visible, collapsible
        "hidden lg:flex",
        isCollapsed ? "w-20" : "w-64"
      )}>
        <div className={clsx(
          "h-16 flex items-center border-b px-6 justify-between",
          isCollapsed && "px-4 flex-col justify-center gap-2 h-auto py-4"
        )}>
          {!isCollapsed && <span className="font-black text-primary tracking-tight">Admin Portal</span>}
          <button
            onClick={toggleSidebar}
            className="p-2 hover:bg-gray-100 rounded-xl text-gray-500 transition-colors"
          >
            {isCollapsed ? <Menu className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
        </div>

        <nav className="p-4 space-y-2 flex-1">
          {[
            { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
            { to: "/admin/posts", label: "Post Moderation", icon: FileText },
            { to: "/admin/magazines", label: "Magazines", icon: BookOpen },
            { to: "/admin/users", label: "Users", icon: Users },
          ].map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              title={isCollapsed ? label : ""}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all",
                isActive(to),
                isCollapsed && "justify-center px-0"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCollapsed && label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t">
          <button
            onClick={() => signOut()}
            title={isCollapsed ? "Sign Out" : ""}
            className={clsx(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-all",
              isCollapsed && "justify-center px-0"
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      <aside className={clsx(
        "border-r bg-white flex flex-col fixed h-screen z-50 top-0 left-0 w-64 lg:hidden transition-transform duration-300",
        isMobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center border-b px-6 justify-between">
          <span className="font-black text-primary tracking-tight">Admin Portal</span>
          <button onClick={closeMobile} className="p-2 hover:bg-gray-100 rounded-xl text-gray-500">
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>
        <nav className="p-4 space-y-2 flex-1">
          {[
            { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
            { to: "/admin/posts", label: "Post Moderation", icon: FileText },
            { to: "/admin/magazines", label: "Magazines", icon: BookOpen },
            { to: "/admin/users", label: "Users", icon: Users },
          ].map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} onClick={closeMobile}
              className={clsx("flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all", isActive(to))}>
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t">
          <button onClick={() => { signOut(); closeMobile(); }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-all">
            <LogOut className="h-4 w-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={clsx(
        "flex-1 flex flex-col overflow-hidden min-w-0 transition-all duration-300",
        isCollapsed ? "lg:ml-20" : "lg:ml-64"
      )}>
        {/* Mobile top bar */}
        <header className="h-14 border-b px-4 flex items-center justify-between lg:hidden bg-white sticky top-0 z-30">
          <span className="font-bold text-primary">Admin Portal</span>
          <button onClick={toggleMobile} className="p-2 hover:bg-gray-100 rounded-xl">
            <Menu className="h-5 w-5" />
          </button>
        </header>
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
