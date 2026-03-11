
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import PostCard from "../../components/shared/PostCard";
import { Calendar, User, BookOpen, ArrowLeft } from "lucide-react";
import { format } from "date-fns";

export default function MagazineDetail() {
    const { id } = useParams();

    // Fetch Magazine Details
    const { data: magazine, isLoading: magLoading } = useQuery({
        queryKey: ["public-magazine", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("magazines")
                .select(`*, editor:profiles(full_name, avatar_url)`)
                .eq("id", id)
                .single();
            if (error) throw error;
            return data;
        },
    });

    // Fetch Approved Articles for this magazine
    const { data: articles, isLoading: articlesLoading } = useQuery({
        queryKey: ["magazine-articles-public", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("posts")
                .select(`*, author:profiles(full_name, avatar_url)`)
                .eq("magazine_id", id)
                .eq("status", "approved")
                .order("created_at", { ascending: false });
            if (error) throw error;
            return data;
        },
    });

    if (magLoading || articlesLoading) {
        return (
            <div className="max-w-7xl mx-auto px-6 py-20 animate-pulse space-y-12">
                <div className="h-96 bg-gray-100 rounded-[2.5rem] w-full"></div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-64 bg-gray-100 rounded-3xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    if (!magazine) {
        return (
            <div className="max-w-7xl mx-auto px-6 py-40 text-center space-y-6">
                <h1 className="text-4xl font-black">Magazine not found</h1>
                <p className="text-gray-500">The issue you are looking for might have been moved or doesn't exist.</p>
                <Link to="/" className="inline-flex items-center gap-2 text-primary font-bold hover:underline">
                    <ArrowLeft className="h-4 w-4" /> Back to Home
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-20 pb-20">
            {/* Magazine Hero */}
            <section className="max-w-7xl mx-auto px-6 pt-12">
                <div className="relative h-[500px] rounded-[3rem] overflow-hidden shadow-2xl isolate">
                    {magazine.cover_image ? (
                        <img src={magazine.cover_image} className="absolute inset-0 w-full h-full object-cover -z-10" alt={magazine.title} />
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-primary via-blue-600 to-indigo-700 -z-10"></div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>

                    <div className="absolute bottom-0 left-0 w-full p-10 md:p-16 space-y-6">
                        <Link to="/" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md text-white text-xs font-black uppercase tracking-widest border border-white/20 hover:bg-white/20 transition-all mb-4">
                            <ArrowLeft className="h-3 w-3" /> Back to Home
                        </Link>

                        <div className="space-y-4">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 backdrop-blur-md text-blue-200 text-[10px] font-black uppercase tracking-widest border border-blue-400/30">
                                <BookOpen className="h-3 w-3" />
                                Special Issue
                            </div>
                            <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight leading-tight max-w-4xl drop-shadow-2xl">
                                {magazine.title}
                            </h1>
                            <p className="text-xl text-white/80 font-medium max-w-2xl leading-relaxed">
                                {magazine.description}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-8 pt-8 border-t border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-white/20">
                                    {magazine.editor?.avatar_url ? (
                                        <img src={magazine.editor.avatar_url} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-white/10 text-white font-bold">
                                            {magazine.editor?.full_name?.charAt(0)}
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 font-black uppercase tracking-widest leading-none mb-1">Curated By</p>
                                    <p className="text-white font-bold">{magazine.editor?.full_name}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 text-white">
                                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                                    <Calendar className="h-5 w-5 opacity-60" />
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 font-black uppercase tracking-widest leading-none mb-1">Published On</p>
                                    <p className="font-bold">{format(new Date(magazine.created_at), "MMMM dd, yyyy")}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 text-white">
                                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center font-black italic">
                                    #
                                </div>
                                <div>
                                    <p className="text-[10px] text-white/50 font-black uppercase tracking-widest leading-none mb-1">Total Stories</p>
                                    <p className="font-bold">{articles?.length || 0} Articles</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Articles Grid */}
            <section className="max-w-7xl mx-auto px-6 space-y-12">
                <div className="flex items-end justify-between border-b pb-8">
                    <div className="space-y-2">
                        <h2 className="text-4xl font-black tracking-tight text-gray-900">Featured Articles</h2>
                        <p className="text-gray-500 font-medium">Inside this edition: perspectives, investigations, and campus chronicles.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                    {articles?.map((article) => (
                        <PostCard key={article.id} post={article} />
                    ))}

                    {articles?.length === 0 && (
                        <div className="col-span-full py-20 text-center space-y-4">
                            <div className="text-6xl text-gray-200">📭</div>
                            <h3 className="text-xl font-bold text-gray-900">No articles in this issue yet</h3>
                            <p className="text-gray-500">The editor is still finalizing the curation for this magazine.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Newsletter / Join Section */}
            <section className="max-w-7xl mx-auto px-6">
                <div className="p-12 rounded-[3rem] bg-gray-900 text-white flex flex-col md:flex-row items-center justify-between gap-12 overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-[100px]"></div>
                    <div className="space-y-4 relative z-10 max-w-xl text-center md:text-left">
                        <h2 className="text-4xl font-black tracking-tight leading-tight">Hungry for more campus stories?</h2>
                        <p className="text-gray-400 font-medium leading-relaxed">Subscribe to our weekly newsletter to get the best of CampusInk delivered straight to your inbox every Monday.</p>
                    </div>
                    <div className="flex w-full md:w-auto gap-4 relative z-10">
                        <input type="email" placeholder="student@university.edu" className="px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all min-w-[300px]" />
                        <button className="px-8 py-4 bg-primary text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">Subscribe</button>
                    </div>
                </div>
            </section>
        </div>
    );
}
