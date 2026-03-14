import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { format } from "date-fns";
import { Check, X, Trash2, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import clsx from "clsx";
import Modal from "../../components/shared/Modal";
import { useToast } from "../../context/ToastContext";
import { notificationService } from "../../services/notificationService";

export default function AdminPosts() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [filter, setFilter] = useState("pending"); // 'pending' | 'all' | 'reported'
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, postId: null });
  const [approveAllModalIsOpen, setApproveAllModalIsOpen] = useState(false);

  const { data: posts } = useQuery({
    queryKey: ["admin-posts", filter],
    queryFn: async ({ signal }) => {
      try {
        let query = supabase
          .from("posts")
          .select(`
            *, 
            author:profiles(full_name, email),
            reports:reports(count)
          `)
          .order("created_at", { ascending: false })
          .abortSignal(signal);

        if (filter === "pending") {
          query = query.in("status", ["pending", "pending_editor", "approved_by_editor"]);
        } else if (filter === "reported") {
          // We'll filter the results in JS after fetching with reports count
        }

        const { data, error } = await query;
        if (error) throw error;

        if (filter === "reported") {
          return data.filter(post => post.reports?.[0]?.count > 0);
        }

        return data;
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        if (signal.aborted) return [];
        throw err;
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const { error } = await supabase
        .from("posts")
        .update({ status })
        .eq("id", id);
      if (error) throw error;

      // Notify author
      const { data: post } = await supabase
        .from("posts")
        .select("author_id, title")
        .eq("id", id)
        .single();

      if (post) {
        try {
          await notificationService.createNotification({
            userId: post.author_id,
            actorId: (await supabase.auth.getUser()).data.user?.id,
            type: status === "approved" ? "post_approved" : "post_rejected",
            postId: id,
            content: `Your post "${post.title}" has been ${status}.`
          });
        } catch (notifErr) {
          console.error("Failed to create admin action notification:", notifErr);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["admin-posts"]);
      queryClient.invalidateQueries(["admin-stats"]);
      showToast("Post status updated");
    },
  });

  const approveAllMutation = useMutation({
    mutationFn: async () => {
      const { data: pendingPosts, error: fetchError } = await supabase
        .from("posts")
        .select("id, author_id, title")
        .in("status", ["pending", "pending_editor", "approved_by_editor"]);

      if (fetchError) throw fetchError;
      if (!pendingPosts || pendingPosts.length === 0) return 0;

      // 2. Perform bulk update
      const { error: updateError } = await supabase
        .from("posts")
        .update({ status: "approved" })
        .in("status", ["pending", "pending_editor", "approved_by_editor"]);

      if (updateError) throw updateError;

      // 3. Send notifications asynchronously
      const adminId = (await supabase.auth.getUser()).data.user?.id;
      
      pendingPosts.forEach(async (post) => {
        try {
          await notificationService.createNotification({
            userId: post.author_id,
            actorId: adminId,
            type: "post_approved",
            postId: post.id,
            content: `Your post "${post.title}" has been approved.`
          });
        } catch (notifErr) {
          console.error("Failed to create admin action notification:", notifErr);
        }
      });

      return pendingPosts.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries(["admin-posts"]);
      queryClient.invalidateQueries(["admin-stats"]);
      showToast(`Successfully approved ${count} pending post(s)!`);
      setApproveAllModalIsOpen(false);
    },
    onError: (err) => {
      showToast(`Error bulk approving posts: ${err.message}`, "error");
      setApproveAllModalIsOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["admin-posts"]);
      queryClient.invalidateQueries(["admin-stats"]);
      showToast("Post deleted successfully", "info");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-foreground">Post Moderation</h1>
        <div className="flex bg-muted rounded-lg p-1">
          <button
            onClick={() => setFilter("pending")}
            className={clsx(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              filter === "pending"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Pending
          </button>
          <button
            onClick={() => setFilter("reported")}
            className={clsx(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              filter === "reported"
                ? "bg-background shadow-sm text-foreground text-red-600"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Reported
          </button>
          <button
            onClick={() => setFilter("all")}
            className={clsx(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              filter === "all"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            All Posts
          </button>
        </div>
      </div>

      {filter === "pending" && posts?.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => setApproveAllModalIsOpen(true)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:opacity-90 transition-opacity font-semibold shadow-sm"
          >
            <Check className="h-4 w-4" />
            Approve All Pending ({posts.length})
          </button>
        </div>
      )}

      <div className="border border-border rounded-lg overflow-hidden bg-card">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/50 text-muted-foreground border-b border-border uppercase tracking-wider text-xs font-semibold">
            <tr>
              <th className="px-6 py-4">Post</th>
              <th className="px-6 py-4">Author</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {posts?.map((post) => (
              <tr key={post.id} className="hover:bg-muted/50 transition-colors group">
                <td className="px-6 py-4 font-medium max-w-[300px]">
                  <div className="truncate text-foreground font-semibold group-hover:text-primary transition-colors">{post.title}</div>
                  <Link
                    to={`/posts/${post.id}`}
                    className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 mt-1 font-normal"
                  >
                    View content <ExternalLink className="h-3 w-3" />
                  </Link>
                </td>
                <td className="px-6 py-4 text-muted-foreground">
                  <div className="font-medium text-foreground">{post.author?.full_name}</div>
                  <div className="text-xs text-muted-foreground">{post.author?.email}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <span
                      className={clsx(
                        "inline-flex items-center w-fit px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border",
                        post.status === "approved"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : post.status === "rejected"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-yellow-50 text-yellow-800 border-yellow-200",
                      )}
                    >
                      {post.status}
                    </span>
                    {post.reports?.[0]?.count > 0 && (
                      <span className="inline-flex items-center w-fit px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                        {post.reports[0].count} Reports
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-muted-foreground font-medium">
                  {format(new Date(post.created_at), "MMM d, yyyy")}
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  {["pending", "pending_editor", "approved_by_editor"].includes(post.status) && (
                    <>
                      <button
                        onClick={() =>
                          updateStatusMutation.mutate({
                            id: post.id,
                            status: "approved",
                          })
                        }
                        title="Approve"
                        className="p-1 hover:bg-green-100 text-green-600 rounded transition"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() =>
                          updateStatusMutation.mutate({
                            id: post.id,
                            status: "rejected",
                          })
                        }
                        title="Reject"
                        className="p-1 hover:bg-red-100 text-red-600 rounded transition"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setDeleteModal({ isOpen: true, postId: post.id })}
                    title="Delete"
                    className="p-1 hover:bg-destructive/10 text-destructive rounded transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {posts?.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No posts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, postId: null })}
        onConfirm={() => deleteMutation.mutate(deleteModal.postId)}
        title="Delete Post"
        message="Are you sure you want to permanently delete this post? This will also remove all associated comments and likes. This action cannot be undone."
        confirmText="Permanently Delete"
        type="danger"
      />

      <Modal
        isOpen={approveAllModalIsOpen}
        onClose={() => setApproveAllModalIsOpen(false)}
        onConfirm={() => approveAllMutation.mutate()}
        title="Approve All Pending"
        message={`Are you sure you want to instantly approve all ${posts?.length || 0} currently pending posts? This will make them fully visible to the public and notify their authors.`}
        confirmText={approveAllMutation.isPending ? "Approving..." : "Approve All"}
        type="info"
      />
    </div>
  );
}
