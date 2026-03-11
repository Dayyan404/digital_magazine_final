import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { User, BookOpen, AlertCircle, Heart, FileText, BarChart2 } from "lucide-react";
import PostCard from "../../components/shared/PostCard";
import { format } from "date-fns";

export default function PublicProfile() {
    const { userId } = useParams();

    const { data: profileData, isLoading, error } = useQuery({
        queryKey: ["public-profile-full", userId],
        enabled: !!userId,
        queryFn: async () => {
            // 1. Fetch Profile
            const { data: profile, error: profileError } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", userId)
                .single();

            if (profileError) throw profileError;

            // 2. Fetch Posts (Approved only)
            const { data: posts, error: postsError } = await supabase
                .from("posts")
                .select("*, author:profiles(full_name, avatar_url)")
                .eq("author_id", userId)
                .eq("status", "approved") // Only public approved posts
                .order("created_at", { ascending: false });

            if (postsError) throw postsError;

            // 3. Fetch Magazine Count
            const { count: magazineCount, error: magError } = await supabase
                .from("magazines")
                .select("*", { count: "exact", head: true })
                .eq("editor_id", userId);

            if (magError) console.error("Error fetching magazines:", magError);

            // 4. Calculate Total Likes
            let totalLikes = 0;
            if (posts.length > 0) {
                const postIds = posts.map(p => p.id);
                const { count: likesCount, error: likesError } = await supabase
                    .from("likes")
                    .select("id", { count: "exact", head: true })
                    .in("post_id", postIds);

                if (!likesError) totalLikes = likesCount || 0;
            }

            return {
                profile,
                posts,
                stats: {
                    totalPosts: posts.length,
                    magazineCount: magazineCount || 0,
                    totalLikes
                }
            };
        }
    });

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (error || !profileData?.profile) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h2 className="text-2xl font-bold text-foreground">User not found</h2>
                <p className="text-muted-foreground mt-2">The user you are looking for does not exist or has no public profile.</p>
                <Link to="/" className="mt-6 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
                    Go Home
                </Link>
            </div>
        );
    }

    const { profile, posts, stats } = profileData;

    return (
        <div className="max-w-5xl mx-auto space-y-12 pb-20 px-4 pt-10">
            {/* Profile Header (Matches Dashboard Style) */}
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12 pb-12 border-b border-border">
                {/* Avatar */}
                <div className="relative group">
                    <div className="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden bg-muted border-4 border-card shadow-lg">
                        {profile.avatar_url ? (
                            <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-secondary">
                                <User size={64} />
                            </div>
                        )}
                    </div>
                </div>

                {/* Info & Stats */}
                <div className="flex-1 flex flex-col items-center md:items-start space-y-6">
                    <div className="flex flex-col md:flex-row items-center gap-4">
                        <h1 className="text-2xl md:text-3xl font-bold text-foreground">{profile.full_name || "Unknown User"}</h1>
                    </div>

                    {/* Stats Row */}
                    <div className="flex items-center gap-8 md:gap-12">
                        <div className="text-center md:text-left">
                            <span className="block text-xl font-bold text-foreground">{stats.totalPosts}</span>
                            <span className="text-sm text-muted-foreground">posts</span>
                        </div>
                        <div className="text-center md:text-left">
                            <span className="block text-xl font-bold text-foreground">{stats.magazineCount}</span>
                            <span className="text-sm text-muted-foreground">magazines</span>
                        </div>
                        <div className="text-center md:text-left">
                            <span className="block text-xl font-bold text-foreground">{stats.totalLikes}</span>
                            <span className="text-sm text-muted-foreground">likes received</span>
                        </div>
                    </div>

                    <div className="text-sm text-muted-foreground text-center md:text-left max-w-md">
                        <p>{profile.bio || "Digital enthusiast and content creator."}</p>
                    </div>

                </div>
            </div>

            {/* Content Section */}
            <div className="space-y-8">
                <div className="flex items-center gap-2 border-b border-border pb-4">
                    <FileText className="h-5 w-5 text-foreground" />
                    <h2 className="text-lg font-bold text-foreground uppercase tracking-wider">Published Articles</h2>
                </div>

                {posts.length > 0 ? (
                    <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-xl border border-dashed border-border">
                        <div className="w-12 h-12 bg-muted mx-auto rounded-full flex items-center justify-center mb-3">
                            <FileText className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <p className="text-muted-foreground">This user hasn't published any articles yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
