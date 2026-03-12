import { supabase } from "./supabaseClient";

export const notificationService = {
    // Fetch notifications for a user
    async getNotifications(userId) {
        const { data, error } = await supabase
            .from("notifications")
            .select(`
        *,
        actor:profiles!actor_id(full_name, avatar_url),
        post:posts(title)
      `)
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) throw error;
        return data;
    },

    // Mark a notification as read
    async markAsRead(notificationId) {
        const { error } = await supabase
            .from("notifications")
            .update({ is_read: true })
            .eq("id", notificationId);

        if (error) throw error;
    },

    // Mark all notifications as read for a user
    async markAllAsRead(userId) {
        const { error } = await supabase
            .from("notifications")
            .update({ is_read: true })
            .eq("user_id", userId)
            .eq("is_read", false);

        if (error) throw error;
    },

    // Create a new notification
    async createNotification({ userId, actorId, type, postId, magazineId, content }) {
        // Don't notify if actor is the same as recipient (e.g. liking your own post)
        if (userId === actorId && type !== 'admin_action') return null;

        const { error } = await supabase
            .from("notifications")
            .insert({
                user_id: userId,
                actor_id: actorId,
                type,
                post_id: postId,
                magazine_id: magazineId,
                content
            });
        // Removed .select().single() to avoid RLS return-path blocks 
        // the actor doesn't need to read the recipient's notification data.

        if (error) throw error;
        return true;
    }
};
