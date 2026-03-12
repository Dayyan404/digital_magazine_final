
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { Check, X, Send } from "lucide-react";
import { useState } from "react";
import Modal from "../../components/shared/Modal";
import { useToast } from "../../context/ToastContext";
import { notificationService } from "../../services/notificationService";
import clsx from "clsx";

export default function MagazineDashboard() {
    const { id } = useParams();
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

    // Fetch Magazine Details
    const { data: magazine, isLoading: magLoading } = useQuery({
        queryKey: ["magazine", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("magazines")
                .select("*")
                .eq("id", id)
                .single();
            if (error) throw error;
            return data;
        },
    });

    // Fetch Pending Submissions
    const { data: submissions, isLoading: subLoading } = useQuery({
        queryKey: ["magazine-submissions", id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("posts")
                .select("*, author:profiles(full_name)")
                .eq("magazine_id", id)
                .order("created_at", { ascending: false });
            if (error) throw error;
            return data;
        },
    });

    // Approve Submission
    const approveMutation = useMutation({
        mutationFn: async (postId) => {
            const { error } = await supabase
                .from("posts")
                .update({ status: "approved_by_editor" })
                .eq("id", postId);
            if (error) throw error;

            // Notify author
            const { data: post } = await supabase
                .from("posts")
                .select("author_id, title")
                .eq("id", postId)
                .single();

            if (post) {
                try {
                    await notificationService.createNotification({
                        userId: post.author_id,
                        actorId: (await supabase.auth.getUser()).data.user?.id,
                        type: "post_approved",
                        postId: postId,
                        content: `Your post was approved for the magazine "${magazine?.title}".`
                    });
                } catch (notifErr) {
                    console.error("Failed to create post approval notification:", notifErr);
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["magazine-submissions"]);
            showToast("Post approved!");
        },
        onError: (err) => {
            showToast(`Error: ${err.message}`, "error");
        }
    });

    // Reject Submission
    const rejectMutation = useMutation({
        mutationFn: async (postId) => {
            const { error } = await supabase
                .from("posts")
                .update({ status: "rejected" })
                .eq("id", postId);
            if (error) throw error;

            // Notify author
            const { data: post } = await supabase
                .from("posts")
                .select("author_id, title")
                .eq("id", postId)
                .single();

            if (post) {
                try {
                    await notificationService.createNotification({
                        userId: post.author_id,
                        actorId: (await supabase.auth.getUser()).data.user?.id,
                        type: "post_rejected",
                        postId: postId,
                        content: `Your post was rejected for the magazine "${magazine?.title}".`
                    });
                } catch (notifErr) {
                    console.error("Failed to create post rejection notification:", notifErr);
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["magazine-submissions"]);
            showToast("Post rejected.", "info");
        },
        onError: (err) => {
            showToast(`Error: ${err.message}`, "error");
        }
    });

    // Submit Magazine for Publishing
    const submitMagazineMutation = useMutation({
        mutationFn: async () => {
            const { error } = await supabase
                .from("magazines")
                .update({ status: "published" })
                .eq("id", id);
            if (error) throw error;

            // 2. Publish all approved posts in this magazine
            const { error: postsError } = await supabase
                .from("posts")
                .update({ status: "approved" })
                .eq("magazine_id", id)
                .eq("status", "approved_by_editor");

            if (postsError) throw postsError;

            // Notify admins and followers
            const { data: admins } = await supabase
                .from("profiles")
                .select("id")
                .eq("role", "admin");

            if (admins) {
                for (const admin of admins) {
                    try {
                        await notificationService.createNotification({
                            userId: admin.id,
                            actorId: (await supabase.auth.getUser()).data.user?.id,
                            type: "magazine_published",
                            magazineId: id,
                            content: `Magazine published: "${magazine?.title}"`
                        });
                    } catch (notifErr) {
                        console.error("Failed to create magazine publication notification:", notifErr);
                    }
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["magazine"]);
            showToast("Magazine published successfully!");
        },
        onError: (err) => {
            showToast(`Submission failed: ${err.message}`, "error");
        }
    });

    if (magLoading || subLoading) return <div>Loading dashboard...</div>;

    // const pendingCount = submissions?.filter(s => s.status === 'pending_editor').length || 0;
    const approvedCount = submissions?.filter(s => s.status === 'approved').length || 0;

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="border-b pb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">{magazine.title}</h1>
                        <p className="text-muted-foreground mt-2">{magazine.description}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <span className={clsx(
                            "px-3 py-1 rounded-full text-sm font-medium uppercase",
                            magazine.status === 'published' ? 'bg-green-100 text-green-800' :
                                magazine.status === 'submitted' ? 'bg-blue-100 text-blue-800' :
                                    'bg-yellow-100 text-yellow-800'
                        )}>
                            {magazine.status}
                        </span>
                        {magazine.status === 'draft' && (
                            <button
                                onClick={() => setIsSubmitModalOpen(true)}
                                disabled={approvedCount === 0}
                                className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 disabled:opacity-50"
                            >
                                <Send className="h-4 w-4" />
                                Publish Issue
                            </button>
                        )}
                    </div>
                </div>
                {approvedCount === 0 && magazine.status === 'draft' && (
                    <p className="text-sm text-yellow-600 mt-2">
                        * You need to approve at least one post before publishing.
                    </p>
                )}
            </div>

            {/* Submissions List */}
            <div className="space-y-4">
                <h2 className="text-2xl font-bold">Submissions</h2>

                <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted border-b">
                            <tr>
                                <th className="p-4">Article</th>
                                <th className="p-4">Author</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {submissions?.map(post => (
                                <tr key={post.id} className="hover:bg-muted/50">
                                    <td className="p-4 font-medium">
                                        <div>{post.title}</div>
                                        <Link to={`/posts/${post.id}`} className="text-xs text-primary hover:underline">View</Link>
                                    </td>
                                    <td className="p-4 text-muted-foreground">{post.author?.full_name}</td>
                                    <td className="p-4">
                                        <span className={clsx(
                                            "px-2 py-1 rounded-xs text-xs uppercase font-bold",
                                            post.status === 'approved' ? "text-green-600 bg-green-50" :
                                                post.status === 'rejected' ? "text-red-600 bg-red-50" :
                                                    "text-yellow-600 bg-yellow-50"
                                        )}>
                                            {post.status.replace('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right space-x-2">
                                        {post.status === 'pending_editor' && (
                                            <>
                                                <button
                                                    onClick={() => approveMutation.mutate(post.id)}
                                                    className="p-1.5 bg-green-100 text-green-700 rounded hover:bg-green-200" title="Approve">
                                                    <Check className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => rejectMutation.mutate(post.id)}
                                                    className="p-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200" title="Reject">
                                                    <X className="h-4 w-4" />
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {submissions?.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-muted-foreground">
                                        No submissions yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <Modal
                isOpen={isSubmitModalOpen}
                onClose={() => setIsSubmitModalOpen(false)}
                onConfirm={() => submitMagazineMutation.mutate()}
                title="Publish Magazine?"
                message="Are you sure you want to publish this magazine? It will be immediately visible to the public and all approved posts will go live."
                confirmText="Publish Now"
                type="info"
            />
        </div>
    );
}
