import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { Avatar } from "@/components/Avatar";
import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Loader2, Heart, MessageCircle, UserPlus, AtSign } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";

const typeIcons: Record<string, React.ReactNode> = {
  like: <Heart className="w-4 h-4 text-destructive fill-destructive" />,
  comment: <MessageCircle className="w-4 h-4 text-blue-400" />,
  follow: <UserPlus className="w-4 h-4 text-green-400" />,
  mention: <AtSign className="w-4 h-4 text-yellow-400" />,
  story_view: <Bell className="w-4 h-4 text-primary" />,
};

const typeText: Record<string, (n: any) => string> = {
  like: () => "a aime ta publication",
  comment: (n: any) => `a commente: "${n.commentContent?.slice(0, 30) ?? "..."}${(n.commentContent?.length ?? 0) > 30 ? "..." : ""}"`,
  follow: () => "a commence a te suivre",
  mention: () => "t'a mentionne",
  story_view: () => "a vu ta story",
};

export default function NotificationsPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListNotifications(
    { page: 1 },
    { query: { queryKey: getListNotificationsQueryKey({ page: 1 }), enabled: !!user } }
  );

  const markAllMutation = useMarkAllNotificationsRead();
  const markOneMutation = useMarkNotificationRead();

  const notifications = (data as any)?.notifications ?? [];
  const unreadCount = (data as any)?.unreadCount ?? 0;

  if (!user) { setLocation("/"); return null; }

  const handleMarkAll = () => {
    markAllMutation.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey({ page: 1 }) })
    });
  };

  const handleMark = (id: number) => {
    markOneMutation.mutate({ notificationId: id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey({ page: 1 }) })
    });
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold gradient-text">Notifications</h1>
            {unreadCount > 0 && <p className="text-xs text-muted-foreground">{unreadCount} non lues</p>}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAll}
              data-testid="button-mark-all-read"
              className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
            >
              Tout marquer lu
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : notifications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-20 h-20 rounded-2xl gradient-primary/20 flex items-center justify-center mb-4">
              <Bell className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Pas de notifications</h3>
            <p className="text-muted-foreground text-sm">Tes notifications apparaitront ici</p>
          </motion.div>
        ) : (
          <div className="space-y-1">
            {notifications.map((n: any, i: number) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all hover:bg-secondary ${!n.isRead ? "bg-primary/5 border border-primary/10" : ""}`}
                onClick={() => { if (!n.isRead) handleMark(n.id); if (n.postId) setLocation(`/post/${n.postId}`); else setLocation(`/profile/${n.actor.username}`); }}
                data-testid={`notification-${n.id}`}
              >
                <div className="relative">
                  <Avatar src={n.actor.avatarUrl} name={n.actor.displayName} size="sm" isVerified={n.actor.isVerified} />
                  <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center">
                    {typeIcons[n.type]}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">
                    <span className="font-semibold">{n.actor.username}</span>{" "}
                    <span className="text-muted-foreground">{typeText[n.type]?.(n)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{formatRelativeTime(n.createdAt)}</p>
                </div>
                {n.postImageUrl && (
                  <img src={n.postImageUrl} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                )}
                {!n.isRead && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
