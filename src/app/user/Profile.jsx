import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../services/supabaseClient";
import {
    User,
    Camera,
    Loader2,
    Save,
    Grid,
    Bookmark,
    Heart,
    BarChart3,
    Edit2,
    MapPin,
    GraduationCap,
    Settings,
    X
} from "lucide-react";
import { compressImage } from "../../utils/imageUtils";
import PostCard from "../../components/shared/PostCard";
import clsx from "clsx";

export default function Profile() {
    const { user, profile, refreshProfile } = useAuth();
    const [loading, setLoading] = useState(false);
    const [fullName, setFullName] = useState("");
    const [bio, setBio] = useState("");
    const [phone, setPhone] = useState("");
    const [avatarUrl, setAvatarUrl] = useState("");
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState(null);
    const [activeTab, setActiveTab] = useState("posts");
    const [userPosts, setUserPosts] = useState([]);
    const [savedPosts, setSavedPosts] = useState([]);
    const [likedPosts, setLikedPosts] = useState([]);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [stats, setStats] = useState({
        posts: 0,
        magazines: 0,
        likes: 0,
        views: 0,
        comments: 0
    });

    useEffect(() => {
        if (profile) {
            setFullName(profile.full_name || "");
            setBio(profile.bio || "");
            setPhone(profile.phone || "");
            setAvatarUrl(profile.avatar_url || "");
            fetchStats();
            fetchUserContent();
        }
    }, [profile]);

    async function fetchStats() {
        if (!user) return;

        try {
            const { data: analyticsData, error: analyticsError } = await supabase.rpc("get_user_analytics", {
                target_user_id: user.id,
            });

            const { count: postsCount } = await supabase
                .from('posts')
                .select('*', { count: 'exact', head: true })
                .eq('author_id', user.id);

            const { count: magazinesCount } = await supabase
                .from('magazines')
                .select('*', { count: 'exact', head: true })
                .eq('editor_id', user.id);

            if (analyticsError) console.error("Analytics RPC error:", analyticsError);

            setStats({
                posts: postsCount || 0,
                magazines: magazinesCount || 0,
                likes: analyticsData?.total_likes || 0,
                views: analyticsData?.total_views || 0,
                comments: analyticsData?.total_comments || 0
            });
        } catch (error) {
            console.error("Error fetching stats:", error);
        }
    }

    async function fetchUserContent() {
        if (!user) return;

        try {
            // 1. Fetch User's own posts
            const { data: posts, error: postsError } = await supabase
                .from('posts')
                .select('*, author:profiles(full_name, avatar_url)')
                .eq('author_id', user.id)
                .order('created_at', { ascending: false });

            if (postsError) throw postsError;
            setUserPosts(posts || []);

            // 2. Fetch Saved posts
            const { data: savedData, error: savedError } = await supabase
                .from('bookmarks')
                .select(`
                    post_id,
                    post:posts (
                        *,
                        author:profiles(full_name, avatar_url)
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (savedError) throw savedError;
            setSavedPosts(savedData?.map(item => item.post) || []);

            // 3. Fetch Liked posts
            const { data: likedData, error: likedError } = await supabase
                .from('reactions')
                .select(`
                    post_id,
                    post:posts (
                        *,
                        author:profiles(full_name, avatar_url)
                    )
                `)
                .eq('user_id', user.id)
                .eq('type', 'like')
                .order('id', { ascending: false });

            if (likedError) throw likedError;
            setLikedPosts(likedData?.map(item => item.post) || []);

        } catch (error) {
            console.error("Error fetching user content:", error);
        }
    }

    async function updateProfile() {
        try {
            setLoading(true);
            setMessage(null);

            const updates = {
                id: user.id,
                full_name: fullName,
                bio: bio,
                phone: phone,
                avatar_url: avatarUrl,
            };

            const { error } = await supabase.from("profiles").upsert(updates);
            if (error) throw error;

            if (refreshProfile) await refreshProfile();
            setMessage({ type: "success", text: "Profile updated successfully!" });
            setTimeout(() => {
                setIsEditModalOpen(false);
                setMessage(null);
            }, 1000);
        } catch (error) {
            setMessage({ type: "error", text: error.message });
        } finally {
            setLoading(false);
        }
    }

    async function uploadAvatar(event) {
        try {
            setUploading(true);
            setMessage(null);

            if (!event.target.files || event.target.files.length === 0) {
                throw new Error("You must select an image to upload.");
            }

            const originalFile = event.target.files[0];
            const compressedBlob = await compressImage(originalFile, 500, 0.7);
            const file = new File([compressedBlob], originalFile.name, { type: "image/jpeg" });

            const fileExt = "jpg";
            const fileName = `${user.id}-${Math.random()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("avatars")
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
            setAvatarUrl(data.publicUrl);

            // Auto save avatar update
            const { error: updateError } = await supabase
                .from("profiles")
                .update({ avatar_url: data.publicUrl })
                .eq('id', user.id);

            if (updateError) throw updateError;
            if (refreshProfile) await refreshProfile();

            setMessage({ type: "success", text: "Avatar updated!" });
        } catch (error) {
            setMessage({ type: "error", text: error.message });
        } finally {
            setUploading(false);
        }
    }

    const tabs = [
        { id: "posts", label: "Posts", icon: Grid },
        { id: "stats", label: "Stats", icon: BarChart3 },
        { id: "saved", label: "Saved", icon: Bookmark },
        { id: "liked", label: "Liked", icon: Heart },
    ];

    const detailedStats = [
        { label: "Total Views", value: (stats?.views || 0).toLocaleString() },
        { label: "Total Likes", value: (stats?.likes || 0).toLocaleString() },
        { label: "Total Comments", value: (stats?.comments || 0).toLocaleString() },
        { label: "Engagement Rate", value: stats?.views > 0 ? `${((stats.likes + stats.comments) / stats.views * 100).toFixed(1)}%` : "0%" },
        { label: "Articles Published", value: (stats?.posts || 0).toString() },
    ];

    return (
        <div className="space-y-12 pb-20">
            {/* Header Section */}
            <header className="flex flex-col items-center text-center space-y-6">
                <div className="relative group/avatar">
                    <div className="w-36 h-36 rounded-full overflow-hidden ring-4 ring-white shadow-2xl bg-gray-100 relative">
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                                <User size={80} />
                            </div>
                        )}
                        {uploading && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full">
                                <Loader2 className="w-8 h-8 text-white animate-spin" />
                            </div>
                        )}
                        <label className="absolute inset-0 bg-black/20 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                            <Camera size={24} className="text-white" />
                            <input type="file" accept="image/*" onChange={uploadAvatar} disabled={uploading} className="hidden" />
                        </label>
                    </div>
                </div>

                <div className="space-y-3 max-w-xl">
                    <div className="space-y-1 flex flex-col items-center">
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{fullName || "User Name"}</h1>
                    </div>

                    {bio ? (
                        <p className="text-gray-600 text-sm leading-relaxed">{bio}</p>
                    ) : (
                        <p className="text-gray-400 text-sm italic">No bio added yet.</p>
                    )}

                    {phone && (
                        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-semibold text-gray-500 pt-2">
                            <span className="flex items-center gap-1.5 font-mono">📞 {phone}</span>
                        </div>
                    )}
                </div>

                {/* Main Stats Grid */}
                <div className="grid grid-cols-3 gap-4 sm:gap-8 lg:gap-16 pt-6">
                    <div className="text-center group cursor-default">
                        <p className="text-2xl font-black text-gray-900 group-hover:text-primary transition-colors">{stats.posts}</p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Posts</p>
                    </div>
                    <div className="text-center group cursor-default">
                        <p className="text-2xl font-black text-gray-900 group-hover:text-primary transition-colors">{stats.magazines}</p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Magazines</p>
                    </div>
                    <div className="text-center group cursor-default">
                        <p className="text-2xl font-black text-gray-900 group-hover:text-primary transition-colors">{stats.likes}</p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Likes</p>
                    </div>
                </div>

                <div className="flex gap-4 pt-4">
                    <button
                        onClick={() => setIsEditModalOpen(true)}
                        className="px-8 py-3 bg-primary text-white rounded-2xl text-sm font-black shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95 flex items-center gap-2"
                    >
                        <Edit2 size={16} />
                        Edit Profile
                    </button>
                </div>
            </header>

            {/* Tabs & Content */}
            <div className="max-w-4xl mx-auto space-y-10">
                <div className="flex items-center justify-center gap-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                "flex items-center gap-2 px-6 py-3 text-sm font-bold rounded-2xl transition-all whitespace-nowrap",
                                activeTab === tab.id
                                    ? "bg-primary text-white shadow-md shadow-primary/10"
                                    : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                            )}
                        >
                            <tab.icon size={18} />
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="min-h-[200px]">
                    {activeTab === "posts" ? (
                        userPosts.length > 0 ? (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-500">
                                {userPosts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-gray-300 space-y-4 bg-gray-50/50 rounded-3xl border border-dashed">
                                <Grid size={40} className="opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-widest italic">No posts found</p>
                            </div>
                        )
                    ) : activeTab === "saved" ? (
                        savedPosts.length > 0 ? (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-500">
                                {savedPosts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-gray-300 space-y-4 bg-gray-50/50 rounded-3xl border border-dashed">
                                <Bookmark size={40} className="opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-widest italic">No saved posts</p>
                            </div>
                        )
                    ) : activeTab === "liked" ? (
                        likedPosts.length > 0 ? (
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-500">
                                {likedPosts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-16 text-gray-300 space-y-4 bg-gray-50/50 rounded-3xl border border-dashed">
                                <Heart size={40} className="opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-widest italic">No liked posts</p>
                            </div>
                        )
                    ) : activeTab === "stats" ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-in fade-in duration-500">
                            {detailedStats.map((stat) => (
                                <div key={stat.label} className="bg-white border-b-4 border-b-primary/10 p-8 rounded-3xl flex flex-col gap-1 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                    <span className="text-3xl font-black text-gray-900 tracking-tighter">{stat.value}</span>
                                    <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">{stat.label}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-gray-300 space-y-4 bg-gray-50/50 rounded-3xl border border-dashed">
                            <Grid size={40} className="opacity-20" />
                            <p className="text-xs font-bold uppercase tracking-widest italic">No {activeTab} yet</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Profile Modal */}
            {isEditModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity" onClick={() => setIsEditModalOpen(false)} />

                    <div className="relative bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
                        <div className="p-10 space-y-8">
                            <div className="flex items-center justify-between">
                                <div className="space-y-1">
                                    <h2 className="text-2xl font-black text-gray-900 tracking-tight">Profile Settings</h2>
                                    <p className="text-gray-400 text-xs font-medium">Update your public information</p>
                                </div>
                                <button onClick={() => setIsEditModalOpen(false)} className="p-3 hover:bg-gray-100 rounded-2xl transition-colors">
                                    <X className="h-5 w-5 text-gray-400" />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2 col-span-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                                    <input
                                        type="text"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        placeholder="Your full name"
                                        className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-bold"
                                    />
                                </div>

                                <div className="space-y-2 col-span-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Bio</label>
                                    <textarea
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                        placeholder="Write a short bio about yourself..."
                                        rows={3}
                                        className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-medium resize-none"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Phone</label>
                                    <input
                                        type="text"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="+1 234..."
                                        className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-bold"
                                    />
                                </div>

                                {message && (
                                    <div className={clsx(
                                        "p-4 rounded-2xl text-xs font-black col-span-2 tracking-wide",
                                        message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                                    )}>
                                        {message.text}
                                    </div>
                                )}

                                <div className="flex gap-4 pt-4 col-span-2">
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="flex-1 px-4 py-4 border border-gray-100 rounded-2xl font-black text-gray-400 hover:bg-gray-50 transition-all text-xs uppercase"
                                    >
                                        Dismiss
                                    </button>
                                    <button
                                        onClick={updateProfile}
                                        disabled={loading}
                                        className="flex-[2] flex items-center justify-center gap-2 bg-primary text-white py-4 rounded-2xl font-black transition-all hover:bg-primary/90 disabled:opacity-50 shadow-xl shadow-primary/30 text-xs uppercase"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                        Save Profile
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
