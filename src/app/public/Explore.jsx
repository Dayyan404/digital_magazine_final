import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { Search, User, Filter, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PostCard from "../../components/shared/PostCard";
import clsx from "clsx";

export default function Explore() {
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState("articles");

    const { user } = useAuth();

    const { data: posts, isLoading } = useQuery({
        queryKey: ["explore-posts", searchQuery],
        queryFn: async () => {
            let query = supabase
                .from("posts")
                .select(`
                    *, 
                    author:profiles(full_name, avatar_url),
                    likes:likes(count),
                    comments:comments(count)
                `)
                .eq("status", "approved");

            if (searchQuery) {
                query = query.ilike("title", `%${searchQuery}%`);
            }

            const { data, error } = await query
                .order("created_at", { ascending: false })
                .limit(12);
            if (error) throw error;
            return data;
        },
    });

    // Fetch User's Likes and Bookmarks for optimizing PostCards
    const { data: userInteractions } = useQuery({
        queryKey: ["user-interactions", user?.id],
        enabled: !!user,
        queryFn: async () => {
            const [likesRes, bookmarksRes] = await Promise.all([
                supabase.from("likes").select("post_id").eq("user_id", user.id),
                supabase.from("bookmarks").select("post_id").eq("user_id", user.id)
            ]);

            return {
                likedPostIds: new Set(likesRes.data?.map(l => l.post_id) || []),
                bookmarkedPostIds: new Set(bookmarksRes.data?.map(b => b.post_id) || [])
            };
        }
    });

    const { data: people } = useQuery({
        queryKey: ["explore-people", searchQuery],
        enabled: activeTab === "people",
        queryFn: async () => {
            let query = supabase
                .from("profiles")
                .select("*");

            if (searchQuery) {
                query = query.ilike("full_name", `%${searchQuery}%`);
            }

            const { data, error } = await query.limit(10);
            if (error) throw error;
            return data;
        },
    });

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 min-h-screen">
            {/* Search Header */}
            <div className="flex flex-col items-center space-y-6 max-w-2xl mx-auto">
                <div className="relative w-full group">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-primary transition-colors" />
                    <input
                        type="text"
                        placeholder="Search articles, people, categories... (AI-powered)"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-14 pr-6 py-4 bg-gray-100/80 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none transition-all text-sm font-medium"
                    />
                </div>

                {/* Tab Switcher */}
                <div className="flex p-1.5 bg-gray-100/80 rounded-2xl w-full max-w-sm">
                    <button
                        onClick={() => setActiveTab("articles")}
                        className={clsx(
                            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all",
                            activeTab === "articles" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <Search size={16} />
                        Articles
                    </button>
                    <button
                        onClick={() => setActiveTab("people")}
                        className={clsx(
                            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all",
                            activeTab === "people" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <User size={16} />
                        People
                    </button>
                </div>
            </div>

            {/* Content Section */}
            <div className="mt-12">
                {activeTab === "articles" ? (
                    isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0.5">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <div key={i} className="aspect-square bg-gray-200 animate-pulse rounded-lg" />
                            ))}
                        </div>
                    ) : posts?.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {posts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    initialStats={{
                                        likes: post.likes?.[0]?.count || 0,
                                        comments: post.comments?.[0]?.count || 0,
                                        userLiked: userInteractions?.likedPostIds?.has(post.id),
                                        userBookmarked: userInteractions?.bookmarkedPostIds?.has(post.id)
                                    }}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed text-gray-400">
                            <Search className="mx-auto mb-4 opacity-20" size={40} />
                            <p className="font-bold uppercase text-[10px] tracking-widest">No matching articles found</p>
                        </div>
                    )
                ) : (
                    people?.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {people.map((person) => (
                                <Link
                                    key={person.id}
                                    to={`/user/${person.id}`}
                                    className="p-6 bg-white border border-gray-100 rounded-3xl flex flex-col items-center text-center space-y-4 hover:shadow-xl hover:-translate-y-1 transition-all"
                                >
                                    <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-100">
                                        {person.avatar_url ? (
                                            <img src={person.avatar_url} alt={person.full_name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-50 font-bold text-2xl uppercase">
                                                {person.full_name?.[0]}
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <h4 className="font-bold text-gray-900">{person.full_name || "Unknown"}</h4>
                                        <p className="text-xs text-gray-400 font-medium">@{person.email?.split('@')[0]}</p>
                                    </div>
                                    <button className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2 group">
                                        View Profile
                                        <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed text-gray-400">
                            <User className="mx-auto mb-4 opacity-20" size={40} />
                            <p className="font-bold uppercase text-[10px] tracking-widest">No people found matching your search</p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}
