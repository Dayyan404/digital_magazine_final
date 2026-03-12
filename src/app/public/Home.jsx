import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import PostCard from "../../components/shared/PostCard";
import clsx from "clsx";
import { useAuth } from "../../context/AuthContext";

export default function Home() {
  // Fetch Posts
  const {
    data: posts,
    isLoading: postsLoading,
  } = useQuery({
    queryKey: ["posts-home"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select(`
          *, 
          author:profiles(full_name, avatar_url),
          likes:likes(count),
          comments:comments(count)
        `)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

  // Fetch Magazines
  const {
    data: magazines,
    isLoading: magLoading,
  } = useQuery({
    queryKey: ["magazines-home"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("magazines")
        .select(`*, editor:profiles(full_name, avatar_url)`)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const { user, profile } = useAuth();
  const [activeTopic, setActiveTopic] = useState('All');

  // Fetch Personal Stats for Logged-in User
  const { data: userStats } = useQuery({
    queryKey: ["user-home-stats", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: analyticsData } = await supabase.rpc("get_user_analytics", {
        target_user_id: user.id,
      });
      return {
        views: analyticsData?.total_views || 0,
        comments: analyticsData?.total_comments || 0
      };
    }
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

  if (postsLoading || magLoading) {
    return (
      <div className="space-y-8 animate-pulse max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-[400px] bg-gray-100 rounded-[2rem] w-full"></div>
        <div className="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[400px] bg-gray-100 rounded-3xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      {!user ? (
        <section className="relative pt-20 pb-12 overflow-hidden bg-white isolate">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] -z-10 pointer-events-none">
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-primary/5 to-transparent"></div>
            <div className="absolute top-[10%] right-[15%] w-[30%] h-[30%] bg-blue-400/10 rounded-full blur-[100px] animate-pulse"></div>
            <div className="absolute bottom-[20%] left-[10%] w-[40%] h-[40%] bg-indigo-400/10 rounded-full blur-[120px]"></div>
          </div>

          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                <span className="flex h-2 w-2 rounded-full bg-primary animate-ping"></span>
                Join the Campus Conversation
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter text-gray-900 leading-[0.95]">
                Stories That <br />
                <span className="text-primary italic">Actually</span> Matter.
              </h1>

              <p className="text-xl text-gray-500 max-w-lg leading-relaxed font-medium">
                The premier digital destination for student voices, deep investigative journalism, and creative campus culture.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-4">
                <Link
                  to="/create-post"
                  className="px-8 py-4 bg-primary text-white rounded-2xl font-black text-lg shadow-xl shadow-primary/25 hover:bg-primary/90 transition-all active:scale-95"
                >
                  Start Writing
                </Link>
                <Link
                  to="/explore"
                  className="px-8 py-4 bg-gray-100 text-gray-900 rounded-2xl font-black text-lg hover:bg-gray-200 transition-all"
                >
                  Browse Feed
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-gray-100">
                <div>
                  <p className="text-3xl font-black text-gray-900">500+</p>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Writers</p>
                </div>
                <div className="w-px h-10 bg-gray-100"></div>
                <div>
                  <p className="text-3xl font-black text-gray-900">12.5k</p>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Monthly Readers</p>
                </div>
                <div className="w-px h-10 bg-gray-100"></div>
                <div>
                  <p className="text-3xl font-black text-gray-900">24/7</p>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active Feed</p>
                </div>
              </div>
            </div>

            <div className="hidden lg:block relative">
              <div className="relative z-10 w-full aspect-[4/5] rounded-[2rem] overflow-hidden shadow-2xl rotate-2">
                <img
                  src="https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=800"
                  className="w-full h-full object-cover"
                  alt="Campus Life"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                <div className="absolute bottom-10 left-10 right-10 p-6 glass rounded-2xl border-white/30">
                  <p className="text-white text-sm font-bold uppercase tracking-widest mb-2 opacity-80">Latest Spotlight</p>
                  <h3 className="text-white text-2xl font-black leading-tight">Navigating the Future: Campus Innovation in 2026</h3>
                </div>
              </div>
              {/* Decoration */}
              <div className="absolute -top-10 -right-10 w-64 h-64 bg-primary/20 rounded-full blur-3xl -z-10"></div>
              <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -z-10"></div>
            </div>
          </div>
        </section>
      ) : (
        <section className="max-w-7xl mx-auto px-6 pt-10">
          <div className="p-8 md:p-10 rounded-[2.5rem] bg-gradient-to-br from-primary via-blue-600 to-indigo-700 text-white shadow-2xl shadow-primary/20 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden isolate">
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-[80px] -z-10 animate-pulse"></div>
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-blue-400/20 rounded-full blur-[100px] -z-10"></div>

            <div className="space-y-3 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest border border-white/20">
                <span className="flex h-1.5 w-1.5 rounded-full bg-blue-300"></span>
                Member Exclusive
              </div>
              <h1 className="text-3xl md:text-4xl font-black tracking-tight leading-tight">
                Welcome back, <span className="text-blue-200 italic">{profile?.full_name?.split(' ')[0]}</span>
              </h1>
              <p className="text-blue-50/70 font-medium max-w-md font-sans leading-relaxed text-sm">
                Ready to share something new today? Your audience is waiting for your next big story.
              </p>
              <div className="flex gap-4 pt-3">
                <Link to="/create-post" className="px-6 py-3 bg-white text-primary rounded-xl font-black text-xs shadow-xl shadow-black/10 hover:scale-105 transition-all uppercase tracking-wider">
                  Write New Story
                </Link>
                <Link to="/profile" className="px-6 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-xl font-black text-xs hover:bg-white/20 transition-all uppercase tracking-wider">
                  My Profile
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full md:w-auto relative z-10">
              <div className="p-6 md:p-8 bg-white/10 backdrop-blur-xl rounded-[2rem] border border-white/10 shadow-2xl text-center space-y-1 group hover:bg-white/20 transition-all cursor-default">
                <p className="text-3xl md:text-4xl font-black text-white group-hover:scale-110 transition-transform">{(userStats?.views || 0).toLocaleString()}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 opacity-80">Views</p>
              </div>
              <div className="p-6 md:p-8 bg-white/10 backdrop-blur-xl rounded-[2rem] border border-white/10 shadow-2xl text-center space-y-1 group hover:bg-white/20 transition-all cursor-default">
                <p className="text-3xl md:text-4xl font-black text-white group-hover:scale-110 transition-transform">{(userStats?.comments || 0).toLocaleString()}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 opacity-80">Comments</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Featured Magazines Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-10">
          <div className="space-y-2">
            <h2 className="text-4xl font-black tracking-tight text-gray-900">Curated Magazines</h2>
            <p className="text-gray-500 font-medium font-sans">The best campus stories, bundled into beautiful monthly issues.</p>
          </div>
          <Link to="/explore" className="text-sm font-black text-primary hover:underline underline-offset-4 uppercase tracking-widest">
            View All Magazines
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {magazines?.map((mag) => (
            <Link key={mag.id} to={`/magazine/${mag.id}`} className="group space-y-4">
              <div className="aspect-[3/4] rounded-3xl overflow-hidden bg-gray-100 relative shadow-lg group-hover:shadow-2xl group-hover:-translate-y-2 transition-all duration-500">
                {mag.cover_image ? (
                  <img src={mag.cover_image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={mag.title} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary/5">
                    <span className="text-primary font-black text-xl italic opacity-20 uppercase tracking-tighter -rotate-12">CampusInk</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity"></div>
                <div className="absolute bottom-0 left-0 p-8 space-y-2">
                  <span className="px-2 py-0.5 bg-white/20 backdrop-blur-md rounded text-[10px] text-white font-black uppercase tracking-widest border border-white/30">Issue 04</span>
                  <h3 className="text-white text-2xl font-black leading-tight drop-shadow-lg">{mag.title}</h3>
                </div>
              </div>
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden ring-2 ring-white">
                  {mag.editor?.avatar_url ? (
                    <img src={mag.editor.avatar_url} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold bg-primary/10 text-primary">
                      {mag.editor?.full_name?.charAt(0)}
                    </div>
                  )}
                </div>
                <span className="text-sm font-bold text-gray-700">{mag.editor?.full_name}</span>
                <span className="text-[10px] text-gray-400 font-black uppercase tracking-widest ml-auto italic">Curator</span>
              </div>
            </Link>
          ))}

          {(magazines?.length === 0) && (
            <div className="col-span-full py-20 glass rounded-[2.5rem] flex flex-col items-center justify-center text-center space-y-4 border-dashed border-2 border-gray-200">
              <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center text-2xl">📚</div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold">No issues published yet</h3>
                <p className="text-gray-400 text-sm">Be the first editor to compile a magazine!</p>
              </div>
              <Link to="/create-magazine" className="px-6 py-2 bg-gray-900 text-white rounded-full text-sm font-bold hover:bg-black transition-all">Create Magazine</Link>
            </div>
          )}
        </div>
      </section>

      {/* Topics & Feed Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-4 gap-8 lg:gap-12">
        <div className="lg:col-span-3 space-y-12">
          <div className="flex items-center justify-between border-b pb-6">
            <h2 className="text-3xl font-black tracking-tight">Public Feed</h2>
            <div className="flex gap-2">
              {['All', 'Stories', 'Investigation', 'Art'].map(topic => (
                <button
                  key={topic}
                  onClick={() => setActiveTopic(topic)}
                  className={clsx(
                    "px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest transition-all",
                    activeTopic === topic
                      ? "bg-primary text-white shadow-lg shadow-primary/20"
                      : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                  )}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {posts
              ?.filter(post => {
                if (activeTopic === 'All') return true;
                const type = (post.type || '').toLowerCase();
                if (activeTopic === 'Stories') return type === 'story';
                if (activeTopic === 'Investigation') return type === 'article' || type === 'news';
                if (activeTopic === 'Art') return type === 'drawing' || type === 'poem';
                return false;
              })
              .map(post => (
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
            {posts?.filter(post =>
              activeTopic === 'All' ||
              (post.type || '').toLowerCase() === activeTopic.toLowerCase()
            ).length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center text-2xl">🔍</div>
                  <h3 className="font-bold text-gray-700">No posts in this category</h3>
                  <p className="text-gray-400 text-sm">Try selecting a different topic above.</p>
                </div>
              )}
          </div>
        </div>

        {/* Sidebar / Trending */}
        <aside className="space-y-12">
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
              <span className="w-8 h-px bg-gray-200"></span>
              Trending Now
            </h3>
            <div className="space-y-8">
              {posts?.slice(0, 4).map((post, idx) => (
                <Link key={post.id} to={`/posts/${post.id}`} className="flex gap-4 group">
                  <span className="text-4xl font-black text-gray-100 group-hover:text-primary/20 transition-colors">0{idx + 1}</span>
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">{post.title}</h4>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 italic">{post.author?.full_name}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>


        </aside>
      </section>
    </div>
  );
}
