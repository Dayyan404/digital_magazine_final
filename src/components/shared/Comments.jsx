import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { format } from "date-fns";
import { useAuth } from "../../context/AuthContext";
import { Trash2, Reply, X } from "lucide-react";
import clsx from "clsx";
import Modal from "./Modal";
import { useToast } from "../../context/ToastContext";
import { notificationService } from "../../services/notificationService";

export default function Comments({ postId }) {
  const { user, profile } = useAuth();
  const [newComment, setNewComment] = useState("");
  const [replyTo, setReplyTo] = useState(null); // { id, name }
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, commentId: null });
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: comments, isLoading } = useQuery({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(`*, user:profiles(full_name, avatar_url)`)
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ text, parentId }) => {
      const { error } = await supabase
        .from("comments")
        .insert({
          post_id: postId,
          user_id: user.id,
          comment: text,
          parent_id: parentId || null
        });
      if (error) throw error;

      // 1. Fetch post author and title
      const { data: postData } = await supabase
        .from("posts")
        .select("author_id, title")
        .eq("id", postId)
        .single();

      // 2. If it's a reply, notify the parent comment's author
      if (parentId) {
        const { data: parentComment } = await supabase
          .from("comments")
          .select("user_id")
          .eq("id", parentId)
          .single();

        if (parentComment && parentComment.user_id !== user.id) {
          try {
            await notificationService.createNotification({
              userId: parentComment.user_id,
              actorId: user.id,
              type: "reply",
              postId,
              content: text.substring(0, 50) + (text.length > 50 ? "..." : "")
            });
          } catch (notifErr) {
            console.error("Failed to create reply notification:", notifErr);
          }
        }
      } else {
        // 3. If it's a new comment, notify the post author
        if (postData && postData.author_id !== user.id) {
          try {
            await notificationService.createNotification({
              userId: postData.author_id,
              actorId: user.id,
              type: "comment",
              postId,
              content: text.substring(0, 50) + (text.length > 50 ? "..." : "")
            });
          } catch (notifErr) {
            console.error("Failed to create comment notification:", notifErr);
          }
        }
      }
    },
    onSuccess: () => {
      setNewComment("");
      setReplyTo(null);
      queryClient.invalidateQueries(["comments", postId]);
      showToast("Comment posted successfully!");
    },
    onError: (error) => {
      console.error("Comment submission error:", error);
      showToast(`Error: ${error.message}`, "error");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId) => {
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", postId]);
      showToast("Comment deleted successfully!", "info");
    },
    onError: (error) => {
      showToast(`Delete failed: ${error.message}`, "error");
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    mutation.mutate({ text: newComment, parentId: replyTo?.id });
  };

  if (isLoading) return <div className="animate-pulse text-muted-foreground">Loading comments...</div>;

  // Organize comments into threads
  const mainComments = comments?.filter(c => !c.parent_id) || [];
  const replies = comments?.filter(c => c.parent_id) || [];

  const renderComment = (comment, isReply = false) => {
    const commentReplies = replies.filter(r => r.parent_id === comment.id);

    return (
      <div key={comment.id} className="relative">
        <div
          className={clsx(
            "p-5 rounded-2xl transition-all duration-300 relative group border mb-4",
            isReply
              ? "bg-secondary/10 border-transparent hover:bg-secondary/20"
              : "bg-white border-border shadow-sm hover:shadow-md hover:border-primary/20"
          )}
        >
          <div className="flex gap-4">
            {/* User Avatar */}
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 overflow-hidden border-2 border-white shadow-sm">
              {comment.user?.avatar_url ? (
                <img
                  src={comment.user.avatar_url}
                  className="w-full h-full object-cover"
                  alt={comment.user.full_name}
                />
              ) : (
                <span className="font-extrabold text-primary text-sm">
                  {comment.user?.full_name?.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                  <span className="font-bold text-sm text-foreground tracking-tight">
                    {comment.user?.full_name || "Community Member"}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-muted-foreground/30 hidden sm:block" />
                    <span className="text-[11px] text-muted-foreground font-medium">
                      {format(new Date(comment.created_at), "MMM d, h:mm a")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {user && !isReply && (
                    <button
                      onClick={() => setReplyTo({ id: comment.id, name: comment.user?.full_name || "them" })}
                      className="text-primary hover:bg-primary/10 p-2 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
                      title="Write a reply"
                    >
                      <Reply className="h-3.5 w-3.5" />
                      Reply
                    </button>
                  )}
                  {(profile?.role === "admin" || user?.id === comment.user_id) && (
                    <button
                      onClick={() => setDeleteModal({ isOpen: true, commentId: comment.id })}
                      className="text-destructive hover:bg-destructive/10 p-2 rounded-xl transition-colors"
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-foreground/80 font-medium">
                {comment.comment}
              </p>

              {/* Render nested replies INSIDE the parent box */}
              {commentReplies.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border/50 space-y-4 relative">
                  {commentReplies.map(reply => renderComment(reply, true))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 pt-12 border-t border-border mt-16 pb-20">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-3xl font-black text-foreground tracking-tighter flex items-center gap-3">
            Conversation
            <span className="text-primary bg-primary/10 px-3 py-1 rounded-full text-base font-bold">
              {comments?.length || 0}
            </span>
          </h3>
          <p className="text-sm text-muted-foreground font-medium">Share your thoughts with the community.</p>
        </div>
      </div>

      {/* Main Form (at the top for better accessibility) */}
      <div className="relative group">
        {user ? (
          <form
            onSubmit={handleSubmit}
            className={clsx(
              "relative bg-white p-3 border-2 border-border rounded-3xl transition-all duration-300 shadow-xl shadow-primary/5",
              "focus-within:border-primary/30 focus-within:shadow-primary/10"
            )}
          >
            {replyTo && (
              <div className="px-5 py-3 bg-primary/5 flex items-center justify-between rounded-2xl border border-primary/10 mb-3 animate-in fade-in slide-in-from-top-2">
                <p className="text-xs font-bold text-primary flex items-center gap-2 uppercase tracking-wider">
                  <Reply className="h-3.5 w-3.5" />
                  Replying to <span className="underline decoration-2 underline-offset-4">{replyTo.name}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  className="p-1.5 hover:bg-primary/10 rounded-full text-primary transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-3 px-2">
              <textarea
                rows={replyTo ? 2 : 3}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1 px-4 py-3 bg-transparent border-none focus:ring-0 text-[15px] placeholder:text-muted-foreground/40 resize-none font-medium text-foreground"
                placeholder={replyTo ? `Add to the conversation...` : "What's on your mind?"}
              />
              <button
                type="submit"
                disabled={mutation.isPending || !newComment.trim()}
                className="px-8 py-3 bg-primary text-primary-foreground rounded-2xl font-black text-sm hover:opacity-90 disabled:opacity-50 transition-all shadow-lg shadow-primary/25 mb-1"
              >
                {mutation.isPending ? "Sharing..." : "Post Comment"}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-8 bg-gradient-to-br from-primary/10 to-transparent text-center rounded-3xl border-2 border-dashed border-primary/20">
            <p className="text-base font-bold text-foreground mb-2">Join the discussion!</p>
            <p className="text-sm text-muted-foreground mb-6">You need to be logged in to share your thoughts.</p>
            <a
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-white font-black rounded-2xl hover:shadow-xl hover:shadow-primary/30 transition-all text-sm"
            >
              Log In Now
            </a>
          </div>
        )}
      </div>

      <div className="space-y-8 relative">
        {mainComments.length > 0 ? (
          mainComments.map(comment => renderComment(comment))
        ) : (
          <div className="text-center py-20 bg-muted/30 rounded-[2.5rem] border-2 border-dashed border-border/50">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 border border-border">
              <Reply className="h-8 w-8 text-primary/20 transform -scale-x-100" />
            </div>
            <p className="text-muted-foreground font-bold text-lg">No voices yet.</p>
            <p className="text-sm text-muted-foreground/60">Be the first to speak and start a new story here.</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, commentId: null })}
        onConfirm={() => deleteMutation.mutate(deleteModal.commentId)}
        title="Delete Comment"
        message="Are you sure you want to permanently remove this comment? This action cannot be undone."
        confirmText="Delete Now"
        type="danger"
      />
    </div>
  );
}
