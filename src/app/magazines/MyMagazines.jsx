import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { useAuth } from "../../context/AuthContext";
import { PlusCircle, BookOpen, Clock, CheckCircle, XCircle, Edit, Trash2, AlertTriangle, Loader2, X } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";

export default function MyMagazines() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [deleteId, setDeleteId] = useState(null);
    const [toast, setToast] = useState(null);

    const { data: magazines, isLoading } = useQuery({
        queryKey: ["my-magazines", user?.id],
        enabled: !!user?.id,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("magazines")
                .select("*")
                .eq("editor_id", user.id)
                .order("created_at", { ascending: false });

            if (error) throw error;
            return data;
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (magId) => {
            const { error } = await supabase.from("magazines").delete().eq("id", magId);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["my-magazines"] });
            // Invalidate other relevant queries if needed
            queryClient.invalidateQueries({ queryKey: ["user-dashboard-redesign"] });
            setDeleteId(null);
            showToast("Magazine deleted successfully", "success");
        },
        onError: (error) => {
            setDeleteId(null);
            showToast("Failed to delete: " + error.message, "error");
        }
    });

    const showToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const confirmDelete = () => {
        if (deleteId) {
            deleteMutation.mutate(deleteId);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">My Magazines</h1>
                    <p className="text-muted-foreground mt-1">
                        Manage your digital publications and issues.
                    </p>
                </div>
                <Link
                    to="/create-magazine"
                    className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-lg hover:opacity-90 transition-all font-medium shadow-sm hover:shadow-md"
                >
                    <PlusCircle className="h-5 w-5" />
                    Create Magazine
                </Link>
            </div>

            {!magazines?.length ? (
                <div className="border-2 border-dashed border-border rounded-xl p-12 text-center bg-muted/30">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                        <BookOpen className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">No magazines yet</h3>
                    <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                        Start your journey as an editor by creating your first digital magazine issue.
                    </p>
                    <Link
                        to="/create-magazine"
                        className="text-primary font-medium hover:underline"
                    >
                        Create your first magazine &rarr;
                    </Link>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {magazines.map((magazine) => (
                        <div
                            key={magazine.id}
                            className="group flex flex-col bg-card border border-border rounded-xl overflow-hidden hover:shadow-md transition-all duration-300"
                        >
                            <div className="relative h-48 bg-muted overflow-hidden">
                                {magazine.cover_image ? (
                                    <img
                                        src={magazine.cover_image}
                                        alt={magazine.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    />
                                ) : (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground bg-muted">
                                        <BookOpen className="h-10 w-10 mb-2 opacity-50" />
                                        <span className="text-sm font-medium">No Cover</span>
                                    </div>
                                )}
                                <div className="absolute top-3 right-3">
                                    <span
                                        className={clsx(
                                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-sm backdrop-blur-md",
                                            magazine.status === "published"
                                                ? "bg-green-100/90 text-green-700"
                                                : magazine.status === "submitted"
                                                    ? "bg-blue-100/90 text-blue-700"
                                                    : "bg-yellow-100/90 text-yellow-700"
                                        )}
                                    >
                                        {magazine.status === "published" && <CheckCircle className="h-3 w-3" />}
                                        {magazine.status === "submitted" && <Clock className="h-3 w-3" />}
                                        {magazine.status === "draft" && <Edit className="h-3 w-3" />}
                                        {magazine.status}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col flex-1 p-5">
                                <div className="mb-4">
                                    <h3 className="text-xl font-bold text-foreground mb-2 line-clamp-1">
                                        {magazine.title}
                                    </h3>
                                    <p className="text-sm text-muted-foreground line-clamp-2">
                                        {magazine.description || "No description provided."}
                                    </p>
                                </div>

                                <div className="mt-auto pt-4 border-t border-border flex items-center justify-between">
                                    <button
                                        onClick={() => setDeleteId(magazine.id)}
                                        className="flex items-center gap-1.5 text-xs font-medium text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded-md hover:bg-destructive/10"
                                        title="Delete Magazine"
                                    >
                                        <Trash2 size={14} />
                                        Delete
                                    </button>

                                    <Link
                                        to={`/magazine/${magazine.id}/dashboard`}
                                        className="inline-flex items-center text-sm font-semibold text-primary hover:underline"
                                    >
                                        Manage Issue &rarr;
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-card w-full max-w-md rounded-xl shadow-2xl border border-border p-6 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
                                <AlertTriangle size={24} />
                            </div>

                            <div>
                                <h3 className="text-xl font-bold text-foreground">Delete Magazine?</h3>
                                <p className="text-muted-foreground mt-2 text-sm">
                                    Are you sure? This will <strong>NOT</strong> delete the posts inside, but they will be unlinked from this magazine.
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
