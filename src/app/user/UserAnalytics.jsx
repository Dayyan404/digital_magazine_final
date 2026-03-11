
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { BarChart as BarChartIcon, Heart, MessageCircle, Eye, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell
} from "recharts";

export default function UserAnalytics() {
    const { user } = useAuth();

    // Fetch static stats
    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: ["user-analytics", user.id],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_user_analytics", {
                target_user_id: user.id,
            });
            if (error) throw error;
            return Array.isArray(data) ? data[0] : data;
        },
    });

    // Fetch engagement history (Trend data)
    const { data: trendData, isLoading: isTrendLoading } = useQuery({
        queryKey: ["user-engagement-trend", user.id],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_user_engagement_history", {
                target_user_id: user.id,
                days_limit: 7
            });
            if (error) throw error;
            return data;
        }
    });

    // Fetch top posts
    const { data: topPosts } = useQuery({
        queryKey: ["user-top-posts", user.id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("posts")
                .select(`
                    id, 
                    title, 
                    views, 
                    created_at, 
                    cover_image,
                    likes:likes(count),
                    comments:comments(count)
                `)
                .eq("author_id", user.id)
                .order("views", { ascending: false })
                .limit(5);
            if (error) throw error;

            return data.map(post => ({
                name: post.title.length > 20 ? post.title.substring(0, 20) + "..." : post.title,
                value: post.views,
                ...post,
                likes_count: post.likes?.[0]?.count || 0,
                comments_count: post.comments?.[0]?.count || 0
            }));
        }
    });

    if (isStatsLoading || isTrendLoading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-muted-foreground font-medium animate-pulse">Analyzing your reach...</p>
        </div>
    );

    return (
        <div className="space-y-8 pb-12">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-black tracking-tight">Content Analytics</h1>
                <div className="flex items-center gap-2 text-sm font-bold text-muted-foreground bg-muted px-4 py-2 rounded-2xl">
                    <TrendingUp className="h-4 w-4" />
                    Last 7 Days
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                <div className="p-6 border rounded-[2rem] bg-white shadow-xl shadow-blue-500/5 flex items-center gap-6 group hover:border-blue-500/20 transition-all">
                    <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <Eye className="h-7 w-7" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider">Total Views</p>
                        <p className="text-4xl font-black text-foreground">{stats?.total_views || 0}</p>
                    </div>
                </div>

                <div className="p-6 border rounded-[2rem] bg-white shadow-xl shadow-red-500/5 flex items-center gap-6 group hover:border-red-500/20 transition-all">
                    <div className="p-4 bg-red-50 text-red-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <Heart className="h-7 w-7" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider">Total Likes</p>
                        <p className="text-4xl font-black text-foreground">{stats?.total_likes || 0}</p>
                    </div>
                </div>

                <div className="p-6 border rounded-[2rem] bg-white shadow-xl shadow-green-500/5 flex items-center gap-6 group hover:border-green-500/20 transition-all">
                    <div className="p-4 bg-green-50 text-green-600 rounded-2xl group-hover:scale-110 transition-transform">
                        <MessageCircle className="h-7 w-7" />
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider">Comments</p>
                        <p className="text-4xl font-black text-foreground">{stats?.total_comments || 0}</p>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="grid gap-8 lg:grid-cols-2">
                {/* Engagement Trend */}
                <div className="p-8 border rounded-[2.5rem] bg-white border-border/50 shadow-2xl shadow-black/5">
                    <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                        Engagement Trend
                        <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full uppercase">Activity</span>
                    </h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trendData}>
                                <defs>
                                    <linearGradient id="colorLikes" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '20px',
                                        border: 'none',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                        padding: '12px 16px'
                                    }}
                                    itemStyle={{ fontWeight: 'bold' }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="likes"
                                    stroke="var(--color-primary)"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorLikes)"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="comments"
                                    stroke="#10b981"
                                    strokeWidth={4}
                                    fillOpacity={0}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Popularity Comparison */}
                <div className="p-8 border rounded-[2.5rem] bg-white border-border/50 shadow-2xl shadow-black/5">
                    <h3 className="text-xl font-black mb-8 flex items-center gap-3">
                        Post Reach
                        <span className="text-[10px] font-bold bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full uppercase">Views</span>
                    </h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topPosts}>
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                                    dy={10}
                                />
                                <YAxis hide />
                                <Tooltip
                                    cursor={{ fill: '#f8fafc' }}
                                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="value" radius={[10, 10, 10, 10]} barSize={40}>
                                    {topPosts?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={index === 0 ? 'var(--color-primary)' : '#e2e8f0'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Top Performing Posts Table */}
            <div className="border rounded-[2.5rem] overflow-hidden bg-white shadow-2xl shadow-black/5">
                <div className="p-8 border-b bg-muted/20">
                    <h3 className="text-xl font-black flex items-center gap-3">
                        <BarChartIcon className="h-6 w-6 text-primary" />
                        Conversion Details
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="px-8 py-4 font-bold uppercase tracking-wider text-[10px]">Preview</th>
                                <th className="px-4 py-4 font-bold uppercase tracking-wider text-[10px]">Content Title</th>
                                <th className="px-4 py-4 font-bold uppercase tracking-wider text-[10px]">Views</th>
                                <th className="px-4 py-4 font-bold uppercase tracking-wider text-[10px]">Likes</th>
                                <th className="px-4 py-4 font-bold uppercase tracking-wider text-[10px]">Comments</th>
                                <th className="px-8 py-4 font-bold uppercase tracking-wider text-[10px] text-right">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y border-t">
                            {topPosts?.map(post => (
                                <tr key={post.id} className="hover:bg-muted/30 group transition-colors">
                                    <td className="px-8 py-4">
                                        <Link to={`/posts/${post.id}`}>
                                            <div className="w-16 h-10 rounded-xl overflow-hidden bg-muted border-2 border-white shadow-sm group-hover:scale-105 transition-transform">
                                                {post.cover_image ? (
                                                    <img src={post.cover_image} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-muted-foreground uppercase">No Img</div>
                                                )}
                                            </div>
                                        </Link>
                                    </td>
                                    <td className="px-4 py-4 font-bold">
                                        <Link to={`/posts/${post.id}`} className="hover:text-primary transition-colors line-clamp-1">
                                            {post.title}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-4">
                                        <span className="font-black text-foreground">{post.views.toLocaleString()}</span>
                                    </td>
                                    <td className="px-4 py-4 font-bold text-red-600">
                                        {post.likes_count}
                                    </td>
                                    <td className="px-4 py-4 font-bold text-green-600">
                                        {post.comments_count}
                                    </td>
                                    <td className="px-8 py-4 text-right text-muted-foreground font-bold">
                                        {new Date(post.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                    </td>
                                </tr>
                            ))}
                            {topPosts?.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-8 py-16 text-center">
                                        <div className="max-w-xs mx-auto space-y-3">
                                            <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto text-muted-foreground/30">
                                                <TrendingUp className="h-8 w-8" />
                                            </div>
                                            <p className="font-bold text-muted-foreground">No distribution data yet.</p>
                                            <p className="text-xs text-muted-foreground/60 leading-relaxed">Publish your first article to start tracking audience engagement.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

