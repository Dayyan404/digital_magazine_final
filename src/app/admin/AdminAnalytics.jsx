
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { Users, FileText, BookOpen, MessageSquare, TrendingUp, PieChart as PieChartIcon } from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend
} from "recharts";

const COLORS = ['#6366f1', '#ec4899', '#f97316', '#14b8a6', '#8b5cf6'];

export default function AdminAnalytics() {

    const { data: stats, isLoading: isStatsLoading } = useQuery({
        queryKey: ["admin-analytics"],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_admin_analytics");
            if (error) throw error;
            return data;
        },
    });

    const { data: historyData, isLoading: isHistoryLoading } = useQuery({
        queryKey: ["admin-platform-history"],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_admin_platform_history", { days_limit: 14 });
            if (error) throw error;
            return data;
        }
    });

    const { data: distributionData, isLoading: isDistLoading } = useQuery({
        queryKey: ["admin-content-distribution"],
        queryFn: async () => {
            const { data, error } = await supabase.rpc("get_admin_content_distribution");
            if (error) throw error;
            return data;
        }
    });

    if (isStatsLoading || isHistoryLoading || isDistLoading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-muted-foreground font-medium">Aggregating platform data...</p>
        </div>
    );

    return (
        <div className="space-y-8 pb-12">
            <div className="flex items-center justify-between">
                <h1 className="text-4xl font-black tracking-tight text-foreground">Platform Analytics</h1>
                <div className="bg-indigo-50/50 text-indigo-600 px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-indigo-100 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Live System Status
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-4">
                {/* Users */}
                <div className="p-6 border-2 border-border/50 rounded-[2rem] bg-indigo-50/20 shadow-xl shadow-indigo-500/5 group hover:border-indigo-500/20 transition-all">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform shadow-inner">
                            <Users className="h-6 w-6" />
                        </div>
                        <h3 className="font-black text-xs text-indigo-900/40 uppercase tracking-widest">Users</h3>
                    </div>
                    <p className="text-4xl font-black text-indigo-950">{stats.total_users}</p>
                </div>

                {/* Posts */}
                <div className="p-6 border-2 border-border/50 rounded-[2rem] bg-pink-50/20 shadow-xl shadow-pink-500/5 group hover:border-pink-500/20 transition-all">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-pink-100 text-pink-600 rounded-2xl group-hover:scale-110 transition-transform shadow-inner">
                            <FileText className="h-6 w-6" />
                        </div>
                        <h3 className="font-black text-xs text-pink-900/40 uppercase tracking-widest">Articles</h3>
                    </div>
                    <p className="text-4xl font-black text-pink-950">{stats.total_posts}</p>
                </div>

                {/* Magazines */}
                <div className="p-6 border-2 border-border/50 rounded-[2rem] bg-orange-50/20 shadow-xl shadow-orange-500/5 group hover:border-orange-500/20 transition-all">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl group-hover:scale-110 transition-transform shadow-inner">
                            <BookOpen className="h-6 w-6" />
                        </div>
                        <h3 className="font-black text-xs text-orange-900/40 uppercase tracking-widest">Editions</h3>
                    </div>
                    <p className="text-4xl font-black text-orange-950">{stats.total_magazines}</p>
                </div>

                {/* Comments */}
                <div className="p-6 border-2 border-border/50 rounded-[2rem] bg-teal-50/20 shadow-xl shadow-teal-500/5 group hover:border-teal-500/20 transition-all">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-teal-100 text-teal-600 rounded-2xl group-hover:scale-110 transition-transform shadow-inner">
                            <MessageSquare className="h-6 w-6" />
                        </div>
                        <h3 className="font-black text-xs text-teal-900/40 uppercase tracking-widest">Voices</h3>
                    </div>
                    <p className="text-4xl font-black text-teal-950">{stats.total_comments}</p>
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                {/* Platform Growth Chart */}
                <div className="lg:col-span-2 p-8 border-2 border-border/50 rounded-[2.5rem] bg-white shadow-2xl shadow-black/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                    <h3 className="text-xl font-black mb-10 flex items-center gap-3">
                        Platform Growth
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full uppercase tracking-tighter">14 Day Trend</span>
                    </h3>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={historyData}>
                                <defs>
                                    <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        borderRadius: '24px',
                                        border: 'none',
                                        boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)',
                                        padding: '16px 24px',
                                        background: 'rgba(255, 255, 255, 0.9)',
                                        backdropFilter: 'blur(10px)'
                                    }}
                                />
                                <Legend verticalAlign="top" height={36} iconType="circle" />
                                <Area
                                    name="New Articles"
                                    type="monotone"
                                    dataKey="posts"
                                    stroke="#6366f1"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorPosts)"
                                />
                                <Area
                                    name="Social Likes"
                                    type="monotone"
                                    dataKey="likes"
                                    stroke="#ec4899"
                                    strokeWidth={4}
                                    fillOpacity={0}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Content Distribution Pie */}
                <div className="p-8 border-2 border-border/50 rounded-[2.5rem] bg-white shadow-2xl shadow-black/5 flex flex-col">
                    <h3 className="text-xl font-black mb-10 flex items-center gap-3">
                        Content Mix
                        <span className="text-[10px] font-bold bg-teal-100 text-teal-600 px-3 py-1 rounded-full uppercase">Diversity</span>
                    </h3>
                    <div className="h-[300px] w-full flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={distributionData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={90}
                                    paddingAngle={8}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {distributionData?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-6 pt-6 border-t border-dashed space-y-3">
                        <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            <span>Top Category</span>
                            <span className="text-indigo-600">{distributionData?.[0]?.name || 'N/A'}</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-500 rounded-full w-[70%]"></div>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
}
