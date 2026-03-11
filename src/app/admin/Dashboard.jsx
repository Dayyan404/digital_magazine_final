
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { Users, FileText, BookOpen, MessageSquare, AlertCircle, TrendingUp } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export default function AdminDashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["admin-stats-extended"],
    queryFn: async ({ signal }) => {
      const [
        { count: pendingCount },
        { count: userCount },
        { count: postCount },
        { count: magazineCount },
        { count: commentCount },
      ] = await Promise.all([
        supabase.from("posts").select("*", { count: "exact", head: true }).eq("status", "pending").abortSignal(signal),
        supabase.from("profiles").select("*", { count: "exact", head: true }).abortSignal(signal),
        supabase.from("posts").select("*", { count: "exact", head: true }).abortSignal(signal),
        supabase.from("magazines").select("*", { count: "exact", head: true }).abortSignal(signal),
        supabase.from("comments").select("*", { count: "exact", head: true }).abortSignal(signal),
      ]);

      return {
        pendingCount: pendingCount || 0,
        userCount: userCount || 0,
        postCount: postCount || 0,
        magazineCount: magazineCount || 0,
        commentCount: commentCount || 0
      };
    },
  });

  const { data: historyData } = useQuery({
    queryKey: ["admin-platform-history-dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_platform_history", { days_limit: 7 });
      if (error) throw error;
      return data;
    }
  });

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="text-muted-foreground animate-pulse font-medium">Loading platform insights...</p>
    </div>
  );

  if (error) return (
    <div className="p-6 bg-destructive/10 text-destructive rounded-2xl flex items-center gap-3 border border-destructive/20">
      <AlertCircle className="h-5 w-5" />
      <p className="font-bold">Dashboard Error: {error.message}</p>
    </div>
  );

  return (
    <div className="space-y-10 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tight">Admin Dashboard</h1>
          <p className="text-muted-foreground font-medium">Strategic overview of your digital publication.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-2xl border border-primary/10 text-xs font-black uppercase tracking-widest">
          <TrendingUp className="h-4 w-4" />
          Live Status
        </div>
      </div>

      <div className="grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {/* Pending Action Item - Highlighted */}
        <div className="p-6 border-2 border-orange-200 rounded-[2rem] bg-gradient-to-br from-orange-50 to-white shadow-xl shadow-orange-500/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
          <div className="absolute right-0 top-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <AlertCircle className="h-24 w-24 text-orange-600" />
          </div>
          <div className="relative z-10">
            <h3 className="font-black text-[10px] uppercase tracking-widest text-orange-800/60 mb-2">Pending Review</h3>
            <p className="text-5xl font-black text-orange-700 leading-none">{stats?.pendingCount}</p>
            <p className="text-xs text-orange-600 mt-4 font-bold flex items-center gap-1.5">
              Take Action Soon
            </p>
          </div>
        </div>

        {/* Users */}
        <div className="p-6 border-2 border-border/40 rounded-[2rem] bg-white shadow-xl shadow-indigo-500/5 flex flex-col justify-between group hover:border-indigo-500/20 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Members</h3>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform">
              <Users className="h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-black text-foreground">{stats?.userCount}</p>
        </div>

        {/* Posts */}
        <div className="p-6 border-2 border-border/40 rounded-[2rem] bg-white shadow-xl shadow-pink-500/5 flex flex-col justify-between group hover:border-pink-500/20 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Stories</h3>
            <div className="p-3 bg-pink-50 text-pink-600 rounded-2xl group-hover:scale-110 transition-transform">
              <FileText className="h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-black text-foreground">{stats?.postCount}</p>
        </div>

        {/* Magazines */}
        <div className="p-6 border-2 border-border/40 rounded-[2rem] bg-white shadow-xl shadow-purple-500/5 flex flex-col justify-between group hover:border-purple-500/20 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Editions</h3>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl group-hover:scale-110 transition-transform">
              <BookOpen className="h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-black text-foreground">{stats?.magazineCount}</p>
        </div>

        {/* Comments */}
        <div className="p-6 border-2 border-border/40 rounded-[2rem] bg-white shadow-xl shadow-teal-500/5 flex flex-col justify-between group hover:border-teal-500/20 transition-all">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-black text-[10px] uppercase tracking-widest text-muted-foreground">Voices</h3>
            <div className="p-3 bg-teal-50 text-teal-600 rounded-2xl group-hover:scale-110 transition-transform">
              <MessageSquare className="h-6 w-6" />
            </div>
          </div>
          <p className="text-4xl font-black text-foreground">{stats?.commentCount}</p>
        </div>
      </div>

      {/* Hero Graph Section */}
      <div className="grid gap-10">
        <div className="p-10 border-2 border-border/30 rounded-[3rem] bg-white shadow-2xl shadow-black/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:scale-110 transition-transform duration-700"></div>
          <div className="flex items-center justify-between mb-10 relative z-10">
            <div>
              <h3 className="text-2xl font-black mb-1">Platform Performance</h3>
              <p className="text-sm text-muted-foreground font-medium">Tracking engagement and content velocity for the past 7 days.</p>
            </div>
          </div>

          <div className="h-[350px] w-full relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData}>
                <defs>
                  <linearGradient id="dashboardPosts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '24px',
                    border: 'none',
                    boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)',
                    padding: '20px',
                    fontWeight: 'bold'
                  }}
                />
                <Area
                  name="New Posts"
                  type="monotone"
                  dataKey="posts"
                  stroke="var(--color-primary)"
                  strokeWidth={5}
                  fillOpacity={1}
                  fill="url(#dashboardPosts)"
                />
                <Area
                  name="Likes Given"
                  type="monotone"
                  dataKey="likes"
                  stroke="#ec4899"
                  strokeWidth={5}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

