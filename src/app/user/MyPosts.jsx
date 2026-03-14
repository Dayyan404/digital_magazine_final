import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import clsx from "clsx";
import { Trash2, Pencil, Loader2, AlertTriangle, CheckCircle, X } from "lucide-react";

export default function MyPosts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState(null); // ID of post to delete
  const [toast, setToast] = useState(null); // { message, type }

  const { data: posts, isLoading } = useQuery({
    queryKey: ["my-posts"],
    queryFn: async ({ signal }) => {
      console.log("MyPosts: Fetching posts for user", user?.id);
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("author_id", user.id)
        .order("created_at", { ascending: false })
        .abortSignal(signal);

      if (error) throw error;
      return data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (postId) => {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-posts"] });
      // Also invalidate dashboard/analytics stats if needed
      queryClient.invalidateQueries({ queryKey: ["user-dashboard-redesign"] });
      queryClient.invalidateQueries({ queryKey: ["user-analytics"] });

      setDeleteId(null);
      showToast("Post deleted successfully", "success");
    },
    onError: (error) => {
      setDeleteId(null);
      showToast("Failed to delete post: " + error.message, "error");
    }
  });

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDeleteClick = (postId) => {
    setDeleteId(postId);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId);
    }
  };

  if (isLoading) return (
    <div className="flex justify-center items-center py-20">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );

  return (
    <div className="space-y-6 relative">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">My Posts</h1>
        <Link
          to="/create-post"
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:opacity-90 transition-colors"
        >
          Write New
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts?.map((post) => (
          <div
            key={post.id}
            className="group bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col"
          >
            <div className="relative aspect-video bg-muted overflow-hidden">
              <Link to={`/posts/${post.id}`} className="block w-full h-full">
                {post.cover_image ? (
                  <img
                    src={post.cover_image}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted">
                    <span className="text-sm">No Cover</span>
                  </div>
                )}
              </Link>
              <div className="absolute top-2 right-2">
                <span
                  className={clsx(
                    "px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide shadow-sm backdrop-blur-md",
                    post.status === "approved"
                      ? "bg-green-100/90 text-green-700"
                      : post.status === "rejected"
                        ? "bg-red-100/90 text-red-700"
                        : "bg-yellow-100/90 text-yellow-700"
                  )}
                >
                  {post.status.replace('_', ' ')}
                </span>
              </div>
            </div>

            <div className="p-5 flex flex-col flex-1">
              <div className="text-xs text-muted-foreground mb-2 font-medium">
                {format(new Date(post.created_at), "MMM d, yyyy")}
              </div>
              <h3 className="font-bold text-lg text-foreground mb-2 line-clamp-2 leading-tight group-hover:text-primary transition-colors">
                <Link to={`/posts/${post.id}`}>{post.title}</Link>
              </h3>

              <div className="mt-auto pt-4 flex items-center justify-between border-t border-border">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/edit-post/${post.id}`}
                    className="flex items-center gap-1.5 text-xs font-medium text-foreground hover:text-primary transition-colors px-2 py-1 rounded-md hover:bg-primary/10"
                    title="Edit Post"
                  >
                    <Pencil size={14} />
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDeleteClick(post.id)}
                    className="flex items-center gap-1.5 text-xs font-medium text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded-md hover:bg-destructive/10"
                    title="Delete Post"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>

                <Link
                  to={`/posts/${post.id}`}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  View Article &rarr;
                </Link>
              </div>
            </div>
          </div>
        ))}

        {posts?.length === 0 && (
          <div className="col-span-full text-center py-16 px-4 border-2 border-dashed border-border rounded-xl bg-muted/30">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">📝</span>
            </div>
            <h3 className="text-lg font-medium text-foreground mb-1">No posts yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              You haven't written any posts yet. Start sharing your ideas with the world!
            </p>
            <Link
              to="/create-post"
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-primary-foreground bg-primary hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
            >
              Write your first post
            </Link>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-md rounded-xl shadow-2xl border border-border p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                <AlertTriangle size={24} />
              </div>

              <div>
                <h3 className="text-xl font-bold text-foreground">Delete Post?</h3>
                <p className="text-muted-foreground mt-2 text-sm">
                  Are you sure you want to delete this post? This action cannot be undone and will remove all associated comments and likes.
                </p>
              </div>

              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={() => setDeleteId(null)}
                  className="flex-1 px-4 py-2 border border-input rounded-lg hover:bg-muted text-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={deleteMutation.isPending}
                  className="flex-1 px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {deleteMutation.isPending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
          <div className={clsx(
            "flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border",
            toast.type === "success"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          )}>
            {toast.type === "success" ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
            <span className="font-medium text-sm">{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-2 hover:opacity-70"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
