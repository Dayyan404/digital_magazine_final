import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Layouts
import PublicLayout from "../components/layout/PublicLayout";
import AdminLayout from "../components/layout/AdminLayout";
import UserLayout from "../components/layout/UserLayout";

// Pages (function components needed)
import Home from "../app/public/Home";
import Login from "../app/auth/Login";
import Register from "../app/auth/Register";
import AdminDashboard from "../app/admin/Dashboard";
import AdminPosts from "../app/admin/Posts";
import CreatePost from "../app/user/CreatePost";
import AdminMagazines from "../app/admin/Magazines";
import CreateMagazine from "../app/magazines/CreateMagazine";
import MagazineDashboard from "../app/magazines/MagazineDashboard";
import PostDetail from "../app/public/PostDetail";
import MyPosts from "../app/user/MyPosts";
import Profile from "../app/user/Profile";
import AdminLogin from "../app/admin/AdminLogin";
import AdminUsers from "../app/admin/Users";
import MyMagazines from "../app/magazines/MyMagazines";
import PublicProfile from "../app/public/PublicProfile";
import Analytics from "../app/user/Analytics";
import Explore from "../app/public/Explore";
import MagazineDetail from "../app/public/MagazineDetail";
import Notifications from "../app/user/Notifications";
import LoadingScreen from "../components/common/LoadingScreen";

const ProtectedRoute = ({ children, roleRequired }) => {
  const { user, profile, loading } = useAuth();

  if (loading && !profile) {
    console.log("ProtectedRoute: Loading...");
    return <LoadingScreen />;
  }

  if (!user) {
    console.log("ProtectedRoute: No user, redirecting to login");
    return <Navigate to="/login" />;
  }

  const userRole = profile?.role || "user";

  if (roleRequired && userRole !== roleRequired) {
    // Allow admins to access user pages
    if (userRole === 'admin' && roleRequired === 'user') {
      console.log("ProtectedRoute: Admin accessing user route. Granted.");
      return children;
    }

    console.log(`ProtectedRoute: Role mismatch. Required: ${roleRequired}, Has: ${userRole}. Redirecting to /`);
    return <Navigate to="/" />;
  }

  console.log("ProtectedRoute: Access granted");
  return children;
};

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/posts/:id" element={<PostDetail />} />
        <Route path="/magazine/:id" element={<MagazineDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/user/:userId" element={<PublicProfile />} />
        <Route path="/explore" element={<Explore />} />
      </Route>

      {/* User Routes */}
      <Route
        element={
          <ProtectedRoute roleRequired="user">
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/profile" element={<Profile />} />
        <Route path="/create-post" element={<CreatePost />} />
        <Route path="/edit-post/:id" element={<CreatePost />} />
        <Route path="/my-posts" element={<MyPosts />} />
        <Route path="/create-magazine" element={<CreateMagazine />} />
        <Route path="/my-magazines" element={<MyMagazines />} />
        <Route path="/magazine/:id/dashboard" element={<MagazineDashboard />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/notifications" element={<Notifications />} />
      </Route>

      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute roleRequired="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="posts" element={<AdminPosts />} />
        <Route path="magazines" element={<AdminMagazines />} />
        <Route path="users" element={<AdminUsers />} />
      </Route>
    </Routes>
  );
}
