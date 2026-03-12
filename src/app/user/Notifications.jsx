import { useNotifications } from "../../hooks/useNotifications";
import { Bell, Check, ExternalLink, Trash2, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import clsx from "clsx";

export default function Notifications() {
    const { notifications, isLoading, unreadCount, markAsRead, markAllAsRead } = useNotifications();
    const navigate = useNavigate();

    const getNotificationLink = (n) => {
        if (n.post_id) return `/posts/${n.post_id}`;
        if (n.magazine_id) return `/magazine/${n.magazine_id}`;
        return "#";
    };

    const getNotificationIcon = (type) => {
        switch (type) {
            case "like": return "❤️";
            case "comment":
            case "reply": return "💬";
            case "post_approved": return "✅";
            case "post_rejected": return "❌";
            case "magazine_submission": return "📚";
            default: return "🔔";
        }
    };

    const getNotificationText = (n) => {
        const actorName = n.actor?.full_name || "Someone";
        switch (n.type) {
            case "like":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        <strong className="text-foreground">{actorName}</strong> liked your post{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </p>
                );
            case "comment":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        <strong className="text-foreground">{actorName}</strong> commented on{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </p>
                );
            case "reply":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        <strong className="text-foreground">{actorName}</strong> replied to your comment on{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </p>
                );
            case "post_approved":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        Your post <strong className="text-foreground">"{n.post?.title}"</strong> has been{" "}
                        <span className="text-green-600 font-bold uppercase tracking-widest text-[10px] bg-green-50 px-2 py-0.5 rounded-full border border-green-100 ml-1">Approved</span>
                    </p>
                );
            case "post_rejected":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        Your post <strong className="text-foreground">"{n.post?.title}"</strong> was{" "}
                        <span className="text-red-600 font-bold uppercase tracking-widest text-[10px] bg-red-50 px-2 py-0.5 rounded-full border border-red-100 ml-1">Rejected</span>
                    </p>
                );
            case "magazine_submission":
                return (
                    <p className="text-sm font-medium text-muted-foreground leading-relaxed">
                        <strong className="text-foreground">{actorName}</strong> submitted a post to your magazine{" "}
                        <strong className="text-foreground">"{n.post?.title}"</strong>
                    </p>
                );
            default:
                return <p className="text-sm text-foreground">{n.content || "New notification"}</p>;
        }
    };

    if (isLoading) return (
        <div className="max-w-4xl mx-auto py-12 px-4 space-y-8 animate-pulse">
            <div className="h-10 w-48 bg-gray-100 rounded-xl" />
            <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="h-24 bg-gray-50 rounded-[2rem]" />
                ))}
            </div>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto py-12 px-4 space-y-10 min-h-screen">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors group"
                    >
                        <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                        Back
                    </button>
                    <h1 className="text-4xl font-black text-foreground tracking-tight flex items-center gap-4">
                        Notifications
                        {unreadCount > 0 && (
                            <span className="bg-primary text-white text-xs px-3 py-1 rounded-full font-bold">
                                {unreadCount} New
                            </span>
                        )}
                    </h1>
                    <p className="text-muted-foreground font-medium">Keep track of your engagement and publication status.</p>
                </div>

                {unreadCount > 0 && (
                    <button
                        onClick={() => markAllAsRead()}
                        className="flex items-center gap-2 px-6 py-3 bg-primary/10 text-primary rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary/20 transition-all"
                    >
                        <Check className="h-4 w-4" />
                        Mark all as read
                    </button>
                )}
            </div>

            {/* Notifications List */}
            <div className="space-y-4">
                {notifications?.length > 0 ? (
                    notifications.map((n) => (
                        <div
                            key={n.id}
                            className={clsx(
                                "p-6 sm:p-8 rounded-[2.5rem] border-2 transition-all relative overflow-hidden group",
                                n.is_read
                                    ? "bg-white border-border/50 hover:border-border hover:shadow-xl hover:shadow-black/5"
                                    : "bg-primary/[0.02] border-primary/20 shadow-xl shadow-primary/5 hover:bg-primary/[0.04]"
                            )}
                        >
                            <div className="flex flex-col sm:flex-row items-start gap-6 relative z-10">
                                {/* Icon/Avatar */}
                                <div className="relative">
                                    <div className="h-16 w-16 rounded-[1.5rem] bg-gray-100 border-2 border-white shadow-sm overflow-hidden flex-shrink-0">
                                        {n.actor?.avatar_url ? (
                                            <img src={n.actor.avatar_url} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="h-full w-full flex items-center justify-center text-xl font-black text-muted-foreground bg-gray-50 uppercase tracking-tighter">
                                                {n.actor?.full_name?.charAt(0) || "?"}
                                            </div>
                                        )}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 h-8 w-8 bg-white rounded-xl shadow-lg flex items-center justify-center text-sm border border-border">
                                        {getNotificationIcon(n.type)}
                                    </div>
                                </div>

                                <div className="flex-1 space-y-3 min-w-0">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 italic">
                                            {n.type.replace('_', ' ')}
                                        </span>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                            {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                        </p>
                                    </div>

                                    <div className="pr-12">
                                        {getNotificationText(n)}
                                    </div>

                                    <div className="flex items-center gap-4 pt-2">
                                        <Link
                                            to={getNotificationLink(n)}
                                            onClick={() => !n.is_read && markAsRead(n.id)}
                                            className="px-5 py-2 bg-gray-50 text-foreground border border-border rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:bg-primary hover:text-white hover:border-primary transition-all group"
                                        >
                                            <ExternalLink className="h-3 w-3 group-hover:scale-110 transition-transform" />
                                            View Details
                                        </Link>
                                        {!n.is_read && (
                                            <button
                                                onClick={() => markAsRead(n.id)}
                                                className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline underline-offset-4"
                                            >
                                                Mark as read
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Decoration */}
                            <div className={clsx(
                                "absolute -right-8 -top-8 w-32 h-32 rounded-full blur-3xl opacity-10 transition-transform duration-700 group-hover:scale-110",
                                n.is_read ? "bg-gray-400" : "bg-primary"
                            )} />
                        </div>
                    ))
                ) : (
                    <div className="py-24 px-8 text-center glass rounded-[3rem] border-2 border-dashed border-border/50 bg-gray-50/50">
                        <div className="w-20 h-20 rounded-3xl bg-white shadow-xl flex items-center justify-center mx-auto mb-6 text-muted-foreground/10 border border-border">
                            <Bell className="h-10 w-10" />
                        </div>
                        <h3 className="text-xl font-black text-foreground mb-2">No notifications yet</h3>
                        <p className="text-sm text-muted-foreground font-medium max-w-xs mx-auto leading-relaxed">
                            When someone likes your stories or comments on your thoughts, we'll let you know right here.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
