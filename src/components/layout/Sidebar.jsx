import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    Home,
    Compass,
    PlusSquare,
    BookOpen,
    List,
    BarChart,
    User,
    LogOut,
    ChevronRight,
    ShieldCheck,
    UserCircle,
    UserPlus,
    ChevronLeft,
    Menu,
    X,
    Bell
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSidebar } from "../../context/SidebarContext";
import { useNotifications } from "../../hooks/useNotifications";
import clsx from "clsx";

export default function Sidebar() {
    const { user, profile, signOut } = useAuth();
    const { isCollapsed, toggleSidebar, isMobileOpen, closeMobile } = useSidebar();
    const { unreadCount } = useNotifications();
    const location = useLocation();
    const navigate = useNavigate();

    const isActive = (path) => location.pathname === path;

    const handleSignOut = async () => {
        try {
            await signOut();
            navigate("/login");
        } catch (error) {
            console.error("SignOut error", error);
        }
    };

    const handleNavClick = () => {
        // Close mobile drawer when a nav link is tapped
        closeMobile();
    };

    const publicNavItems = [
        { name: "Home", path: "/", icon: Home },
        { name: "Explore", path: "/explore", icon: Compass },
    ];

    const userNavItems = [
        { name: "Create", path: "/create-post", icon: PlusSquare },
        { name: "Notifications", path: "/notifications", icon: Bell, badge: unreadCount },
        { name: "Magazines", path: "/my-magazines", icon: BookOpen },
        { name: "My Posts", path: "/my-posts", icon: List },
        { name: "Analytics", path: "/analytics", icon: BarChart },
        { name: "Profile", path: "/profile", icon: User },
    ];

    const adminItem = { name: "Admin", path: "/admin", icon: ShieldCheck };

    const navItems = user
        ? [...publicNavItems, ...userNavItems]
        : publicNavItems;

    if (profile?.role === 'admin' && user) {
        navItems.push(adminItem);
    }

    const sidebarContent = (
        <aside className={clsx(
            "border-r bg-white flex flex-col h-full overflow-y-auto transition-all duration-300",
            // On desktop: persistent rail, collapsible
            isCollapsed ? "w-20" : "w-64"
        )}>
            <div className={clsx(
                "p-6 flex items-center justify-between",
                isCollapsed && "px-4 flex-col gap-4"
            )}>
                {!isCollapsed && (
                    <Link to="/" className="flex items-center gap-2 overflow-hidden whitespace-nowrap" onClick={handleNavClick}>
                        <span className="font-extrabold text-2xl tracking-tight text-primary">
                            CampusInk
                        </span>
                    </Link>
                )}
                {/* Desktop collapse toggle — hidden on mobile */}
                <button
                    onClick={toggleSidebar}
                    className="hidden lg:flex p-2 hover:bg-gray-100 rounded-xl text-gray-500 transition-colors"
                    title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                >
                    {isCollapsed ? <Menu className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                </button>
                {/* Mobile close button */}
                <button
                    onClick={closeMobile}
                    className="flex lg:hidden p-2 hover:bg-gray-100 rounded-xl text-gray-500 transition-colors ml-auto"
                    title="Close menu"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {!isCollapsed && (
                <div className="px-6 pb-4">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold opacity-70">
                        Platform
                    </p>
                </div>
            )}

            <nav className="flex-1 px-4 space-y-1">
                {navItems.map((item) => {
                    const Active = isActive(item.path);
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            onClick={handleNavClick}
                            title={isCollapsed ? item.name : ""}
                            className={clsx(
                                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group relative",
                                Active
                                    ? "bg-primary/5 text-primary shadow-sm ring-1 ring-primary/10"
                                    : "text-gray-500 hover:bg-gray-50 hover:text-primary",
                                isCollapsed && "justify-center px-0 lg:px-0"
                            )}
                        >
                            <item.icon className={clsx(
                                "h-5 w-5 transition-transform group-hover:scale-110 shrink-0",
                                Active ? "text-primary" : "text-gray-400 group-hover:text-primary"
                            )} />
                            {/* Always show label on mobile (drawer is full w-64), hide when collapsed on desktop */}
                            <span className={clsx("truncate", isCollapsed && "lg:hidden")}>{item.name}</span>
                            {item.badge > 0 && (
                                <span className={clsx(
                                    "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-black text-white ml-auto",
                                    isCollapsed && "absolute top-1 right-2"
                                )}>
                                    {item.badge > 9 ? "9+" : item.badge}
                                </span>
                            )}
                            {Active && !isCollapsed && !item.badge && <ChevronRight className="ml-auto h-4 w-4" />}
                            {isCollapsed && Active && (
                                <div className="absolute right-0 w-1 h-6 bg-primary rounded-l-full hidden lg:block" />
                            )}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t mt-auto space-y-1">
                {!user ? (
                    <>
                        <Link
                            to="/login"
                            onClick={handleNavClick}
                            className={clsx(
                                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-primary transition-all",
                                isCollapsed && "lg:justify-center lg:px-0"
                            )}
                        >
                            <UserCircle className="h-5 w-5 shrink-0" />
                            <span className={clsx(isCollapsed && "lg:hidden")}>Login</span>
                        </Link>
                        <Link
                            to="/register"
                            onClick={handleNavClick}
                            className={clsx(
                                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold bg-primary text-white hover:opacity-90 transition-all shadow-md shadow-primary/20 mt-2",
                                isCollapsed && "lg:justify-center lg:px-0"
                            )}
                        >
                            <UserPlus className="h-5 w-5 shrink-0" />
                            <span className={clsx(isCollapsed && "lg:hidden")}>Get Started</span>
                        </Link>
                    </>
                ) : (
                    <button
                        onClick={() => { handleSignOut(); handleNavClick(); }}
                        className={clsx(
                            "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all",
                            isCollapsed && "lg:justify-center lg:px-0"
                        )}
                    >
                        <LogOut className="h-5 w-5 shrink-0" />
                        <span className={clsx(isCollapsed && "lg:hidden")}>Log out</span>
                    </button>
                )}
            </div>
        </aside>
    );

    return (
        <>
            {/* ── Desktop: fixed persistent rail ── */}
            <div className={clsx(
                "hidden lg:flex flex-col fixed h-screen z-50 top-0 left-0",
                isCollapsed ? "w-20" : "w-64"
            )}>
                {sidebarContent}
            </div>

            {/* ── Mobile: off-canvas drawer ── */}
            {/* Backdrop */}
            <div
                className={clsx(
                    "fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity duration-300",
                    isMobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                )}
                onClick={closeMobile}
            />
            {/* Drawer panel (always w-64 on mobile, ignores isCollapsed) */}
            <div className={clsx(
                "fixed top-0 left-0 h-full w-64 z-50 lg:hidden transition-transform duration-300",
                isMobileOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                {sidebarContent}
            </div>
        </>
    );
}
