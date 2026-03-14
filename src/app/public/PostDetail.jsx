import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { format } from "date-fns";
import Comments from "../../components/shared/Comments";
import PostInteractions from "../../components/shared/PostInteractions";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function PostDetail() {
  const { id } = useParams();
  const [isFullScreen, setIsFullScreen] = useState(false);

  const {
    data: post,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["post", id],
    queryFn: async ({ signal }) => {
      try {
        const { data, error } = await supabase
          .from("posts")
          .select(`*, author:profiles(full_name, avatar_url)`)
          .eq("id", id)
          .single()
          .abortSignal(signal);

        if (error) throw error;
        return data;
      } catch (err) {
        if (signal.aborted) return null;
        throw err;
      }
    },
  });

  // Increment View Count
  useEffect(() => {
    if (id) {
      const incrementView = async () => {
        const { error } = await supabase.rpc('increment_view_count', { post_id: id });
        if (error) console.error("Error incrementing view count:", error);
      };
      incrementView();
    }
  }, [id]);

  if (isLoading) return <div className="text-center py-12">Loading...</div>;

  if (error || !post)
    return (
      <div className="text-center py-12 text-destructive">Post not found.</div>
    );

  return (
    <div className="max-w-3xl mx-auto space-y-8 px-4 py-8">
      <div className="space-y-4">
        {post.cover_image && (
          <div className="aspect-video bg-muted rounded-lg overflow-hidden cursor-pointer group relative" onClick={() => setIsFullScreen(true)}>
            <img
              src={post.cover_image}
              alt={post.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
              <span className="opacity-0 group-hover:opacity-100 bg-black/50 text-white px-3 py-1.5 rounded-full text-sm font-medium backdrop-blur-sm transition-opacity shadow-sm">
                View Fullscreen
              </span>
            </div>
          </div>
        )}

        <div className="space-y-4 border-b pb-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 text-xs font-semibold tracking-wide uppercase bg-blue-100 text-blue-700 rounded-full">
              Article
            </span>
            <span className="text-sm text-muted-foreground">
              {format(new Date(post.created_at), "MMMM d, yyyy")}
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 leading-[1.15]">
            {post.title}
          </h1>

          <div className="flex items-center justify-between pt-4">
            <Link to={`/user/${post.author_id}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-12 h-12 rounded-full ring-2 ring-offset-2 ring-blue-100 bg-gray-200 flex items-center justify-center overflow-hidden">
                {post.author?.avatar_url ? (
                  <img src={post.author.avatar_url} alt={post.author.full_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-lg font-bold text-gray-500">
                    {post.author?.full_name?.charAt(0)}
                  </span>
                )}
              </div>
              <div>
                <p className="text-base font-semibold text-gray-900">
                  {post.author?.full_name || "Anonymous"}
                </p>
                <p className="text-sm text-gray-500">Author</p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              {/* Share buttons or extra actions could go here */}
            </div>
          </div>
        </div>
      </div>

      <div className="prose prose-lg prose-blue max-w-none text-gray-700 leading-relaxed">
        <div className="whitespace-pre-wrap font-serif sm:font-sans">{post.content}</div>
      </div>

      <PostInteractions postId={post.id} />

      <Comments postId={post.id} />

      {/* Full Screen Image Modal */}
      {isFullScreen && post.cover_image && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setIsFullScreen(false)}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsFullScreen(false);
            }}
            className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors backdrop-blur-md"
            title="Close fullscreen"
          >
            <X className="h-6 w-6" />
          </button>
          
          <img
            src={post.cover_image}
            alt={post.title}
            className="max-w-full max-h-[90vh] object-contain rounded-sm shadow-2xl animate-in zoom-in-95 duration-300"
            onClick={(e) => e.stopPropagation()} // Prevent clicks on image from closing
          />
        </div>
      )}
    </div>
  );
}
