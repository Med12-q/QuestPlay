import { Link, useLocation } from "wouter";
import { Home, Compass, PlusSquare, Bell, MessageCircle, User, Camera } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useListNotifications, useListConversations, getListNotificationsQueryKey, getListConversationsQueryKey } from "@workspace/api-client-react";
import { Avatar } from "@/components/Avatar";

const navItems = [
  { href: "/feed", icon: Home, label: "Feed" },
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/create", icon: PlusSquare, label: "Creer" },
  { href: "/notifications", icon: Bell, label: "Notifications" },
  { href: "/messages", icon: MessageCircle, label: "Messages" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useAuth();

  const { data: notifData } = useListNotifications(
    {},
    { query: { queryKey: getListNotificationsQueryKey({}), enabled: !!user } }
  );
  const { data: convData } = useListConversations({
    query: { queryKey: getListConversationsQueryKey(), enabled: !!user }
  });

  const unreadNotifs = (notifData as any)?.unreadCount ?? 0;
  const unreadMessages = (convData as any[])?.reduce((acc: number, c: any) => acc + (c.unreadCount ?? 0), 0) ?? 0;

  function getBadge(href: string) {
    if (href === "/notifications" && unreadNotifs > 0) return unreadNotifs;
    if (href === "/messages" && unreadMessages > 0) return unreadMessages;
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 h-screen sticky top-0 border-r border-border bg-sidebar p-4 gap-2">
        <div className="flex items-center gap-2 px-3 py-4 mb-4">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
            <Camera className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold gradient-text">SnapQuest</span>
        </div>

        {navItems.map(({ href, icon: Icon, label }) => {
          const badge = getBadge(href);
          const active = location === href || location.startsWith(href + "/");
          return (
            <Link key={href} href={href}>
              <div
                data-testid={`nav-${label.toLowerCase()}`}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer relative ${
                  active
                    ? "bg-primary/10 text-primary font-semibold"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">{label}</span>
                {badge ? (
                  <span className="ml-auto text-xs bg-destructive text-white rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </div>
            </Link>
          );
        })}

        {user && (
          <Link href={`/profile/${user.username}`}>
            <div
              data-testid="nav-profile"
              className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer mt-auto ${
                location.startsWith("/profile")
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Avatar src={user.avatarUrl} name={user.displayName} size="xs" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate text-foreground">{user.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
              </div>
            </div>
          </Link>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-screen pb-20 md:pb-0">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass border-t border-border z-50 flex items-center justify-around px-2 py-2">
        {navItems.map(({ href, icon: Icon, label }) => {
          const badge = getBadge(href);
          const active = location === href || location.startsWith(href + "/");
          return (
            <Link key={href} href={href}>
              <button
                data-testid={`mobile-nav-${label.toLowerCase()}`}
                className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all relative ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className={`w-5 h-5 ${href === "/create" ? "w-7 h-7" : ""}`} />
                {badge ? (
                  <span className="absolute top-0 right-0 text-[9px] bg-destructive text-white rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </button>
            </Link>
          );
        })}
        {user && (
          <Link href={`/profile/${user.username}`}>
            <button data-testid="mobile-nav-profile" className={`p-1 rounded-xl ${location.startsWith("/profile") ? "ring-2 ring-primary" : ""}`}>
              <Avatar src={user.avatarUrl} name={user.displayName} size="xs" />
            </button>
          </Link>
        )}
      </nav>
    </div>
  );
}
