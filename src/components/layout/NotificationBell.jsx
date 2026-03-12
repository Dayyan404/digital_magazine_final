import { useState, useRef, useEffect } from "react";
import { Bell, Check, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { useNotifications } from "../../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import clsx from "clsx";

export default function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
    const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
    const dropdownRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const getNotificationLink = (n) => {
        if (n.post_id) return `/posts/${n.post_id}`;
        if (n.magazine_id) return `/magazine/${n.magazine_id}`;
        return "#";
    };

    const getNotificationText = (n) => {
        const actorName = n.actor?.full_name || "Someone";
        switch (n.type) {
            case "like":
                return (
                    <span>
                        <strong className="text-foreground">{actorName}</strong> liked your post{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </span>
                );
            case "comment":
                return (
                    <span>
                        <strong className="text-foreground">{actorName}</strong> commented on{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </span>
                );
            case "reply":
                return (
                    <span>
                        <strong className="text-foreground">{actorName}</strong> replied to your comment on{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </span>
                );
            case "post_approved":
                return (
                    <span>
                        Your post <strong className="text-foreground">"{n.post?.title}"</strong> has been{" "}
                        <span className="text-green-600 font-bold">approved</span>!
                    </span>
                );
            case "post_rejected":
                return (
                    <span>
                        Your post <strong className="text-foreground">"{n.post?.title}"</strong> was{" "}
                        <span className="text-red-600 font-bold">rejected</span>.
                    </span>
                );
            case "magazine_submission":
                return (
                    <span>
                        <strong className="text-foreground">{actorName}</strong> submitted a post to your magazine{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </span>
                );
            default:
                return n.content || "New notification";
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="relative p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-all focus:outline-none"
            >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-black text-white ring-2 ring-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-3xl border border-border bg-white shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 border-b border-border flex items-center justify-between bg-gray-50/50">
                        <h3 className="font-black text-sm uppercase tracking-widest text-foreground">Notifications</h3>
                        {unreadCount > 0 && (
                            <button
                                onClick={() => markAllAsRead()}
                                className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline"
                            >
                                Mark all as read
                            </button>
                        )}
                    </div>

                    <div className="max-h-[400px] overflow-y-auto">
                        {notifications?.length > 0 ? (
                            <div className="divide-y divide-border">
                                {notifications.map((n) => (
                                    <div
                                        key={n.id}
                                        className={clsx(
                                            "p-4 hover:bg-muted transition-colors relative group",
                                            !n.is_read && "bg-primary/[0.03]"
                                        )}
                                    >
                                        <div className="flex gap-3">
                                            <div className="h-10 w-10 shrink-0 rounded-full bg-gray-100 overflow-hidden border border-border">
                                                {n.actor?.avatar_url ? (
                                                    <img src={n.actor.avatar_url} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-xs font-bold text-muted-foreground uppercase">
                                                        {n.actor?.full_name?.charAt(0) || "?"}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                                                    {getNotificationText(n)}
                                                </p>
                                                <p className="text-[10px] font-bold text-muted-foreground mt-1 flex items-center gap-1.5">
                                                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                                    {!n.is_read && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                                                </p>
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <Link
                                                    to={getNotificationLink(n)}
                                                    onClick={() => {
                                                        setIsOpen(false);
                                                        if (!n.is_read) markAsRead(n.id);
                                                    }}
                                                    className="p-1.5 rounded-lg text-muted-foreground hover:bg-white hover:text-primary transition-all border border-transparent hover:border-border"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </Link>
                                                {!n.is_read && (
                                                    <button
                                                        onClick={() => markAsRead(n.id)}
                                                        className="p-1.5 rounded-lg text-muted-foreground hover:bg-white hover:text-green-600 transition-all border border-transparent hover:border-border"
                                                    >
                                                        <Check className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-12 px-8 text-center space-y-3">
                                <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto text-muted-foreground/20">
                                    <Bell className="h-6 w-6" />
                                </div>
                                <p className="text-sm font-bold text-muted-foreground">All caught up!</p>
                                <p className="text-xs text-muted-foreground/60">We'll notify you when someone interacts with your stories.</p>
                            </div>
                        )}
                    </div>

                    <Link
                        to="/notifications"
                        onClick={() => setIsOpen(false)}
                        className="block p-4 text-center text-xs font-black uppercase tracking-widest text-muted-foreground hover:bg-muted hover:text-foreground border-t border-border transition-all"
                    >
                        View all notifications
                    </Link>
                </div>
            )}
        </div>
    );
}
