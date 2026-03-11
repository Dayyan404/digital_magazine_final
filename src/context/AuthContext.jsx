import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../services/supabaseClient";
import LoadingScreen from "../components/common/LoadingScreen";

const AuthContext = createContext();

// Helper to get cached profile
const getCachedProfile = () => {
  try {
    const cached = localStorage.getItem("user_profile");
    return cached ? JSON.parse(cached) : null;
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(getCachedProfile());
  // If we have a cached profile, we can potentially skip the initial loading state
  // but we still want to verify the session. Let's start with true and flip quickly.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async (userId) => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (error) {
          console.error("Error fetching profile:", error);
        } else {
          setProfile(data);
          localStorage.setItem("user_profile", JSON.stringify(data));
        }
      } catch (error) {
        console.error("Error in fetchProfile:", error);
      } finally {
        setLoading(false);
      }
    };

    const initializeAuth = async () => {
      try {
        // 1. Get initial session
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user) {
          setUser(session.user);
          // 2. Fetch/Update profile
          await fetchProfile(session.user.id);
        } else {
          // No session, clear cache
          localStorage.removeItem("user_profile");
          setProfile(null);
          setUser(null);
          setLoading(false);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        // Background update for profile on every auth change
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
        localStorage.removeItem("user_profile");
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const value = {
    signUp: (data) => supabase.auth.signUp(data),
    signIn: (data) => supabase.auth.signInWithPassword(data),
    signOut: async () => {
      try {
        await supabase.auth.signOut();
      } finally {
        setUser(null);
        setProfile(null);
        localStorage.removeItem("user_profile");
      }
    },
    user,
    profile,
    isAdmin: profile?.role === "admin",
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading && !profile ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
