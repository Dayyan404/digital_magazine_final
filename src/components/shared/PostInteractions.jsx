import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { ThumbsUp, Bookmark, MessageSquare, MoreVertical, Share2, Flag } from "lucide-react";
import clsx from "clsx";
import { useToast } from "../../context/ToastContext";
import { notificationService } from "../../services/notificationService";

export default function PostInteractions({ postId, initialStats }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch interactions data
  const { data: stats } = useQuery({
    queryKey: ["post-interactions", postId],
    initialData: initialStats,
    enabled: !initialStats || initialStats.likes === undefined, // Only fetch if not provided
    queryFn: async () => {
      // 1. Get Like Count
      const { count: likeCount } = await supabase
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("post_id", postId);

      // 2. Get Comment Count
      const { count: commentCount } = await supabase
        .from("comments")
        .select("*", { count: "exact", head: true })
        .eq("post_id", postId);

      let userLiked = false;
      let userBookmarked = false;

      if (user) {
        // 3. Check if user liked
        const { data: likeData } = await supabase
          .from("likes")
          .select("id")
          .eq("post_id", postId)
          .eq("user_id", user.id)
          .maybeSingle();
        userLiked = !!likeData;

        // 4. Check if user bookmarked
        const { data: bookmarkData } = await supabase
          .from("bookmarks")
          .select("id")
          .eq("post_id", postId)
          .eq("user_id", user.id)
          .maybeSingle();
        userBookmarked = !!bookmarkData;
      }

      return {
        likes: likeCount || 0,
        comments: commentCount || 0,
        userLiked,
        userBookmarked,
      };
    },
  });

  // Like Mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Must be logged in");
      if (stats?.userLiked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("likes")
          .insert({ post_id: postId, user_id: user.id });
        if (error) throw error;

        // Fetch post author to notify them
        const { data: postData } = await supabase
          .from("posts")
          .select("author_id, title")
          .eq("id", postId)
          .single();

        if (postData && postData.author_id !== user.id) {
          try {
            await notificationService.createNotification({
              userId: postData.author_id,
              actorId: user.id,
              type: "like",
              postId: postId,
            });
          } catch (notifErr) {
            console.error("Failed to create like notification:", notifErr);
            // Non-blocking: we don't throw so the like itself succeeds
          }
        }
      }
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["post-interactions", postId] });
      const previousStats = queryClient.getQueryData(["post-interactions", postId]);

      if (previousStats) {
        queryClient.setQueryData(["post-interactions", postId], (old) => ({
          ...old,
          userLiked: !old.userLiked,
          likes: old.userLiked ? old.likes - 1 : old.likes + 1,
        }));
      }

      return { previousStats };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousStats) {
        queryClient.setQueryData(["post-interactions", postId], context.previousStats);
      }
      showToast("Error updating like", "error");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["post-interactions", postId] });
    },
  });

  // Bookmark Mutation
  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Must be logged in");
      if (stats?.userBookmarked) {
        const { error } = await supabase
          .from("bookmarks")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("bookmarks")
          .insert({ post_id: postId, user_id: user.id });
        if (error) throw error;
      }
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["post-interactions", postId] });
      const previousStats = queryClient.getQueryData(["post-interactions", postId]);

      if (previousStats) {
        queryClient.setQueryData(["post-interactions", postId], (old) => ({
          ...old,
          userBookmarked: !old.userBookmarked,
        }));
      }

      return { previousStats };
    },
    onError: (err, newTodo, context) => {
      if (context?.previousStats) {
        queryClient.setQueryData(["post-interactions", postId], context.previousStats);
      }
      console.error("Bookmark Error:", err);
      showToast(`Error updating bookmark: ${err.message}`, "error");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["post-interactions", postId] });
      queryClient.invalidateQueries({ queryKey: ["user-dashboard-redesign"] });
    },
  });

  const handleShare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/posts/${postId}`;
    navigator.clipboard.writeText(url);
    showToast("Link copied to clipboard!", "success");
    setIsMenuOpen(false);
  };

  const handleReport = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const { error } = await supabase
        .from("reports")
        .insert({
          post_id: postId,
          user_id: user?.id,
          reason: "Reported by user from interaction menu"
        });

      if (error) throw error;

      // Notify admins about the report (optional but good)
      const { data: admins } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "admin");

      if (admins) {
        for (const admin of admins) {
          try {
            await notificationService.createNotification({
              userId: admin.id,
              actorId: user?.id,
              type: "report",
              postId: postId,
              content: "A post has been reported for review."
            });
          } catch (notifErr) {
            console.error("Failed to create report notification:", notifErr);
          }
        }
      }

      showToast("Post reported for review.", "info");
    } catch (error) {
      console.error("Report Error:", error);
      showToast("Error submitting report", "error");
    }

    setIsMenuOpen(false);
  };

  return (
    <div className="flex items-center gap-4">
      {/* Like Button */}
      <button
        onClick={(e) => {
          e.preventDefault(); // Prevent link navigation if inside a card
          user ? likeMutation.mutate() : showToast("Please login to like posts", "info");
        }}
        className={clsx(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors text-sm font-medium z-10 relative",
          stats?.userLiked
            ? "bg-secondary text-primary"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        <ThumbsUp
          className={clsx("h-4 w-4", stats?.userLiked && "fill-current")}
        />
        <span>{stats?.likes || 0}</span>
      </button>

      {/* Comment Link */}
      <Link
        to={`/posts/${postId}#comments`}
        className="flex items-center gap-1.5 text-muted-foreground text-sm font-medium px-3 py-1.5 z-10 relative hover:text-primary transition-colors"
        onClick={(e) => e.stopPropagation()} // Optional: prevent card click if nested
      >
        <MessageSquare className="h-4 w-4" />
        <span>{stats?.comments || 0}</span>
      </Link>

      {/* Bookmark Button */}
      <button
        onClick={(e) => {
          e.preventDefault();
          user ? bookmarkMutation.mutate() : showToast("Please login to bookmark posts", "info");
        }}
        className={clsx(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors text-sm font-medium z-10 relative",
          stats?.userBookmarked
            ? "bg-yellow-50 text-yellow-600"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        <Bookmark
          className={clsx("h-4 w-4", stats?.userBookmarked && "fill-current")}
        />
      </button>

      {/* More Options Menu */}
      <div className="relative ml-auto" ref={menuRef}>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsMenuOpen(!isMenuOpen);
          }}
          className="p-1.5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-all z-10 relative"
          title="More options"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {isMenuOpen && (
          <div className="absolute right-0 bottom-full mb-2 w-40 bg-white/80 backdrop-blur-xl border border-border rounded-2xl shadow-2xl p-1.5 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <button
              onClick={handleShare}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-gray-700 hover:bg-primary/5 hover:text-primary rounded-xl transition-colors"
            >
              <Share2 className="h-4 w-4" />
              Share Post
            </button>
            <button
              onClick={handleReport}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-red-500 hover:bg-red-50 rounded-xl transition-colors"
            >
              <Flag className="h-4 w-4" />
              Report Post
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
