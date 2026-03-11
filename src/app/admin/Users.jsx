import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../services/supabaseClient";
import { format } from "date-fns";
import {
    Users as UsersIcon,
    Search,
    ShieldCheck,
    ShieldOff,
    Ban,
    CheckCircle2,
    AlertCircle,
    UserCog,
} from "lucide-react";
import clsx from "clsx";
import Modal from "../../components/shared/Modal";
import { useToast } from "../../context/ToastContext";

export default function AdminUsers() {
    const queryClient = useQueryClient();
    const { showToast } = useToast();

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("all"); // 'all' | 'admin' | 'user'
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        type: null, // 'promote' | 'demote' | 'ban' | 'unban'
        user: null,
    });

    // ─── Fetch users (core — no is_banned to avoid breaking if column missing) ────
    const { data: users, isLoading, isError, error } = useQuery({
        queryKey: ["admin-users"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("profiles")
                .select("id, full_name, email, role, avatar_url, created_at")
                .order("created_at", { ascending: false });
            if (error) throw error;
            return data;
        },
    });

    // ─── Try to fetch ban status separately (graceful if column missing) ──────────
    const { data: banData, isError: banColumnMissing } = useQuery({
        queryKey: ["admin-users-ban"],
        retry: false,
        queryFn: async () => {
            const { data, error } = await supabase
                .from("profiles")
                .select("id, is_banned");
            if (error) throw error;
            // Build a map of id → is_banned
            return Object.fromEntries(data.map((u) => [u.id, u.is_banned ?? false]));
        },
    });

    // ─── Update role mutation ─────────────────────────────────────────────────────
    const roleMutation = useMutation({
        mutationFn: async ({ id, role }) => {
            const { error } = await supabase
                .from("profiles")
                .update({ role })
                .eq("id", id);
            if (error) throw error;
        },
        onSuccess: (_, { role }) => {
            queryClient.invalidateQueries(["admin-users"]);
            queryClient.invalidateQueries(["admin-stats-extended"]);
            showToast(`User ${role === "admin" ? "promoted to Admin" : "demoted to User"} successfully`);
        },
        onError: (err) => showToast(`Role update failed: ${err.message}`, "error"),
    });

    // ─── Ban/unban mutation ───────────────────────────────────────────────────────
    const banMutation = useMutation({
        mutationFn: async ({ id, is_banned }) => {
            const { error } = await supabase
                .from("profiles")
                .update({ is_banned })
                .eq("id", id);
            if (error) throw error;
        },
        onSuccess: (_, { is_banned }) => {
            queryClient.invalidateQueries(["admin-users-ban"]);
            showToast(is_banned ? "User has been banned" : "User has been unbanned", is_banned ? "error" : "success");
        },
        onError: (err) => showToast(`Ban action failed: ${err.message}`, "error"),
    });

    // ─── Handle confirm ───────────────────────────────────────────────────────────
    const handleConfirm = () => {
        const { type, user } = confirmModal;
        if (type === "promote") roleMutation.mutate({ id: user.id, role: "admin" });
        else if (type === "demote") roleMutation.mutate({ id: user.id, role: "user" });
        else if (type === "ban") banMutation.mutate({ id: user.id, is_banned: true });
        else if (type === "unban") banMutation.mutate({ id: user.id, is_banned: false });
    };

    // ─── Filtered users ───────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        if (!users) return [];
        return users.filter((u) => {
            const matchesSearch =
                !search ||
                u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
                u.email?.toLowerCase().includes(search.toLowerCase());
            const matchesRole =
                roleFilter === "all" || u.role === roleFilter;
            return matchesSearch && matchesRole;
        });
    }, [users, search, roleFilter]);

    // ─── Modal copy helpers ───────────────────────────────────────────────────────
    const modalConfig = {
        promote: {
            title: "Promote to Admin",
            message: `Grant admin privileges to ${confirmModal.user?.full_name}? They will have full access to the admin panel.`,
            confirmText: "Promote",
            type: "info",
        },
        demote: {
            title: "Demote to User",
            message: `Remove admin privileges from ${confirmModal.user?.full_name}? They will lose access to the admin panel.`,
            confirmText: "Demote",
            type: "danger",
        },
        ban: {
            title: "Ban User",
            message: `Ban ${confirmModal.user?.full_name}? They will be prevented from logging in or interacting with the platform.`,
            confirmText: "Ban User",
            type: "danger",
        },
        unban: {
            title: "Unban User",
            message: `Restore access for ${confirmModal.user?.full_name}? They will be able to log in and use the platform again.`,
            confirmText: "Unban User",
            type: "info",
        },
    };

    const currentModal = confirmModal.type ? modalConfig[confirmModal.type] : {};

    // ─── States ───────────────────────────────────────────────────────────────────
    if (isLoading)
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground animate-pulse font-medium">Loading users…</p>
            </div>
        );

    if (isError)
        return (
            <div className="p-6 bg-destructive/10 text-destructive rounded-2xl flex items-center gap-3 border border-destructive/20">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p className="font-bold">Failed to load users: {error.message}</p>
            </div>
        );

    return (
        <div className="space-y-8 pb-12">
            {/* ── Header ── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-4xl font-black text-foreground tracking-tight">User Management</h1>
                    <p className="text-muted-foreground font-medium">
                        {users?.length ?? 0} registered members
                    </p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-2xl border border-primary/10 text-xs font-black uppercase tracking-widest">
                    <UserCog className="h-4 w-4" />
                    Admin Control
                </div>
            </div>

            {/* ── Migration banner if is_banned column missing ── */}
            {banColumnMissing && (
                <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-sm">
                    <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold text-amber-900">Ban feature requires a DB migration</p>
                        <p className="text-amber-700 mt-1">
                            Run this in your Supabase SQL editor to enable ban/unban:
                        </p>
                        <code className="block mt-2 px-3 py-2 bg-amber-100 rounded-xl text-xs font-mono text-amber-900">
                            ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT FALSE;
                        </code>
                    </div>
                </div>
            )}

            {/* ── Filters ── */}
            <div className="flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Search by name or email…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 rounded-2xl border border-border bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
                    />
                </div>

                {/* Role tab pills */}
                <div className="flex bg-muted rounded-xl p-1 shrink-0">
                    {["all", "user", "admin"].map((r) => (
                        <button
                            key={r}
                            onClick={() => setRoleFilter(r)}
                            className={clsx(
                                "px-4 py-2 rounded-lg text-sm font-bold capitalize transition-colors",
                                roleFilter === r
                                    ? "bg-white shadow-sm text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {r === "all" ? "All" : r === "admin" ? "Admins" : "Users"}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Table ── */}
            <div className="border border-border rounded-[1.5rem] overflow-hidden bg-card shadow-sm">
                <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 text-muted-foreground border-b border-border uppercase tracking-wider text-xs font-semibold">
                        <tr>
                            <th className="px-6 py-4">User</th>
                            <th className="px-6 py-4">Role</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Joined</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {filtered.map((user) => (
                            <tr key={user.id} className="hover:bg-muted/30 transition-colors group">
                                {/* User */}
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        {user.avatar_url ? (
                                            <img
                                                src={user.avatar_url}
                                                alt={user.full_name}
                                                className="w-9 h-9 rounded-full object-cover ring-2 ring-border"
                                            />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-sm ring-2 ring-border">
                                                {user.full_name?.[0]?.toUpperCase() ?? "?"}
                                            </div>
                                        )}
                                        <div>
                                            <div className="font-bold text-foreground group-hover:text-primary transition-colors">
                                                {user.full_name || "—"}
                                            </div>
                                            <div className="text-xs text-muted-foreground">{user.email}</div>
                                        </div>
                                    </div>
                                </td>

                                {/* Role badge */}
                                <td className="px-6 py-4">
                                    <span
                                        className={clsx(
                                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border capitalize",
                                            user.role === "admin"
                                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                                : "bg-gray-100 text-gray-600 border-gray-200"
                                        )}
                                    >
                                        {user.role === "admin" ? (
                                            <ShieldCheck className="h-3 w-3" />
                                        ) : (
                                            <UsersIcon className="h-3 w-3" />
                                        )}
                                        {user.role ?? "user"}
                                    </span>
                                </td>

                                {/* Ban status */}
                                <td className="px-6 py-4">
                                    {banColumnMissing ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border bg-gray-50 text-gray-400 border-gray-200">
                                            —
                                        </span>
                                    ) : (
                                        <span
                                            className={clsx(
                                                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border",
                                                banData?.[user.id]
                                                    ? "bg-red-50 text-red-700 border-red-200"
                                                    : "bg-green-50 text-green-700 border-green-200"
                                            )}
                                        >
                                            {banData?.[user.id] ? (
                                                <Ban className="h-3 w-3" />
                                            ) : (
                                                <CheckCircle2 className="h-3 w-3" />
                                            )}
                                            {banData?.[user.id] ? "Banned" : "Active"}
                                        </span>
                                    )}
                                </td>

                                {/* Joined date */}
                                <td className="px-6 py-4 text-muted-foreground font-medium">
                                    {user.created_at ? format(new Date(user.created_at), "MMM d, yyyy") : "—"}
                                </td>

                                {/* Actions */}
                                <td className="px-6 py-4">
                                    <div className="flex items-center justify-end gap-2">
                                        {/* Role toggle */}
                                        {user.role === "admin" ? (
                                            <button
                                                onClick={() => setConfirmModal({ isOpen: true, type: "demote", user })}
                                                title="Demote to User"
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-all"
                                            >
                                                <ShieldOff className="h-3.5 w-3.5" />
                                                Demote
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => setConfirmModal({ isOpen: true, type: "promote", user })}
                                                title="Promote to Admin"
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-all"
                                            >
                                                <ShieldCheck className="h-3.5 w-3.5" />
                                                Promote
                                            </button>
                                        )}

                                        {/* Ban toggle — always visible; shows migration toast if column missing */}
                                        {!banColumnMissing && banData?.[user.id] ? (
                                            <button
                                                onClick={() => setConfirmModal({ isOpen: true, type: "unban", user })}
                                                title="Unban User"
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 transition-all"
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Unban
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => {
                                                    if (banColumnMissing) {
                                                        showToast(
                                                            "Run migration first: ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT FALSE;",
                                                            "error"
                                                        );
                                                        return;
                                                    }
                                                    setConfirmModal({ isOpen: true, type: "ban", user });
                                                }}
                                                title={banColumnMissing ? "Run DB migration to enable banning" : "Ban User"}
                                                className={clsx(
                                                    "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all",
                                                    banColumnMissing
                                                        ? "bg-gray-50 text-gray-400 border-gray-200 cursor-not-allowed"
                                                        : "bg-red-50 text-red-700 hover:bg-red-100 border-red-200"
                                                )}
                                            >
                                                <Ban className="h-3.5 w-3.5" />
                                                Ban
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                                    <UsersIcon className="h-8 w-8 mx-auto mb-2 opacity-30" />
                                    <p className="font-medium">No users match your search.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* ── Confirmation Modal ── */}
            <Modal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, type: null, user: null })}
                onConfirm={handleConfirm}
                title={currentModal.title}
                message={currentModal.message}
                confirmText={currentModal.confirmText}
                type={currentModal.type}
            />
        </div>
    );
}
