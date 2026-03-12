
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { format } from "date-fns";
import { Check, X, Eye } from "lucide-react";
import { useState } from "react";
import Modal from "../../components/shared/Modal";
import { useToast } from "../../context/ToastContext";
import clsx from "clsx";

export default function AdminMagazines() {
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [publishModal, setPublishModal] = useState({ isOpen: false, magazineId: null });
    const [unpublishModal, setUnpublishModal] = useState({ isOpen: false, magazineId: null });

    // Fetch submitted magazines
    const { data: magazines, isLoading, isError, error: fetchError } = useQuery({
        queryKey: ["admin-magazines"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("magazines")
                .select(`
                    *,
                    editor:profiles!editor_id(full_name, email)
                `)
                .order("created_at", { ascending: false });
            if (error) throw error;
            return data;
        },
    });

    // Publish Magazine
    const publishMutation = useMutation({
        mutationFn: async (magazineId) => {
            // 1. Update magazine status
            const { error: magError } = await supabase
                .from("magazines")
                .update({ status: "published" })
                .eq("id", magazineId);
            if (magError) throw magError;

            // 2. Publish all approved posts in this magazine
            const { error: postsError } = await supabase
                .from("posts")
                .update({ status: "approved" }) // "approved" means public
                .eq("magazine_id", magazineId)
                .eq("status", "approved_by_editor"); // Only approve what editor approved

            if (postsError) throw postsError;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["admin-magazines"]);
            showToast("Magazine Published! All approved posts are now live.");
        },
        onError: (err) => {
            showToast(`Publishing failed: ${err.message}`, "error");
        }
    });

    // Unpublish Magazine
    const unpublishMutation = useMutation({
        mutationFn: async (magazineId) => {
            const { error } = await supabase
                .from("magazines")
                .update({ status: "draft" })
                .eq("id", magazineId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["admin-magazines"]);
            showToast("Magazine unpublished and set to draft.", "info");
        },
        onError: (err) => {
            showToast(`Unpublish failed: ${err.message}`, "error");
        }
    });

    // Reject Magazine (Still kept for draft/published overrides if needed, but renamed)
    const deleteMutation = useMutation({
        mutationFn: async (magazineId) => {
            const { error } = await supabase
                .from("magazines")
                .delete()
                .eq("id", magazineId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(["admin-magazines"]);
            showToast("Magazine deleted.", "info");
        },
        onError: (err) => {
            showToast(`Deletion failed: ${err.message}`, "error");
        }
    });

    if (isLoading) return (
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-muted-foreground font-medium animate-pulse">Loading magazines...</p>
        </div>
    );

    if (isError) return (
        <div className="p-8 bg-red-50 border border-red-200 rounded-3xl text-center space-y-4">
            <X className="w-12 h-12 text-red-500 mx-auto" />
            <h3 className="text-xl font-bold text-red-900">Failed to load magazines</h3>
            <p className="text-red-700 max-w-md mx-auto">{fetchError?.message || "An unexpected error occurred while fetching data."}</p>
            <button
                onClick={() => queryClient.invalidateQueries(["admin-magazines"])}
                className="px-6 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all"
            >
                Retry
            </button>
        </div>
    );

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Magazine Management</h1>

            <div className="border rounded-lg overflow-hidden bg-card">
                <table className="w-full text-left text-sm">
                    <thead className="bg-muted border-b">
                        <tr>
                            <th className="p-4">Magazine</th>
                            <th className="p-4">Editor</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Date</th>
                            <th className="p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {magazines?.map((mag) => (
                            <tr key={mag.id} className="hover:bg-muted/50">
                                <td className="p-4 font-medium">
                                    <div>{mag.title}</div>
                                    <div className="text-xs text-muted-foreground truncate max-w-[200px]">{mag.description}</div>
                                </td>
                                <td className="p-4 text-muted-foreground">
                                    <div>{mag.editor?.full_name}</div>
                                    <div className="text-xs">{mag.editor?.email}</div>
                                </td>
                                <td className="p-4">
                                    <span
                                        className={clsx(
                                            "px-2 py-1 rounded-full text-xs font-medium uppercase",
                                            mag.status === "published"
                                                ? "bg-green-100 text-green-800"
                                                : mag.status === "submitted"
                                                    ? "bg-blue-100 text-blue-800"
                                                    : mag.status === "rejected"
                                                        ? "bg-red-100 text-red-800"
                                                        : "bg-yellow-100 text-yellow-800"
                                        )}
                                    >
                                        {mag.status}
                                    </span>
                                </td>
                                <td className="p-4 text-muted-foreground">{format(new Date(mag.created_at), "MMM d")}</td>
                                <td className="p-4 text-right space-x-2">
                                    <Link
                                        to={`/magazine/${mag.id}/dashboard`}
                                        className="inline-block p-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200" title="View Details">
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                    {mag.status === "published" ? (
                                        <button
                                            onClick={() => setUnpublishModal({ isOpen: true, magazineId: mag.id })}
                                            className="p-1.5 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
                                            title="Unpublish (Return to Draft)"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => setPublishModal({ isOpen: true, magazineId: mag.id })}
                                            className="p-1.5 bg-green-100 text-green-700 rounded hover:bg-green-200"
                                            title="Publish Now"
                                        >
                                            <Check className="h-4 w-4" />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {magazines?.length === 0 && (
                            <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No magazines found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={publishModal.isOpen}
                onClose={() => setPublishModal({ isOpen: false, magazineId: null })}
                onConfirm={() => publishMutation.mutate(publishModal.magazineId)}
                title="Publish Magazine"
                message="Are you sure you want to publish this magazine? All approved posts within this issue will immediately become public."
                confirmText="Publish Now"
                type="info"
            />

            <Modal
                isOpen={unpublishModal.isOpen}
                onClose={() => setUnpublishModal({ isOpen: false, magazineId: null })}
                onConfirm={() => unpublishMutation.mutate(unpublishModal.magazineId)}
                title="Unpublish Magazine?"
                message="This will return the magazine to 'draft' status. Posts will no longer be public."
                confirmText="Unpublish"
                type="warning"
            />
        </div>
    );
}
