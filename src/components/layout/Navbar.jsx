import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { LogOut, User, PenTool } from "lucide-react";
import clsx from "clsx";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    console.log("Navbar: SignOut clicked");
    try {
      await signOut();
      console.log("Navbar: SignOut successful, navigating to login");
      navigate("/login");
    } catch (error) {
      console.error("Navbar: SignOut error", error);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="w-full max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center space-x-2">
          <span className="font-extrabold text-2xl tracking-tight text-primary">DigitalMag<span className="text-foreground">.</span></span>
        </Link>

        <div className="flex items-center gap-6">
          <Link
            to="/"
            className={clsx(
              "text-sm font-medium transition-colors hover:text-primary",
              isActive("/") ? "text-primary" : "text-muted-foreground"
            )}
          >
            Home
          </Link>

          {user ? (
            <>
              {profile?.role === "admin" ? (
                <Link
                  to="/admin"
                  className={clsx(
                    "text-sm font-medium transition-colors hover:text-primary",
                    isActive("/admin") ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  Admin Panel
                </Link>
              ) : (
                <>
                  <Link
                    to="/my-magazines"
                    className="hidden"
                  />
                </>
              )}

              <NotificationBell />

              <Link
                to="/create-post"
                className="flex items-center gap-2 text-sm font-bold bg-primary text-primary-foreground px-5 py-2 rounded-full hover:opacity-90 transition-all shadow-md hover:shadow-lg"
              >
                <PenTool className="h-4 w-4" />
                Write
              </Link>

              <div className="flex items-center gap-3 pl-2 border-l ml-2">
                <Link
                  to="/profile"
                  className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center border border-border overflow-hidden hover:ring-2 hover:ring-primary transition-all shadow-sm"
                  title="Go to Profile"
                >
                  {profile?.avatar_url ? (
                    <img src={profile.avatar_url} alt="Profile" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-5 w-5 text-primary" />
                  )}
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm font-medium text-muted-foreground hover:text-destructive transition-colors p-1"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={clsx(
                  "text-sm font-medium transition-colors hover:text-primary",
                  isActive("/login") ? "text-primary" : "text-muted-foreground"
                )}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="text-sm font-bold bg-primary text-primary-foreground px-5 py-2 rounded-full hover:opacity-90 transition-all shadow-md"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
