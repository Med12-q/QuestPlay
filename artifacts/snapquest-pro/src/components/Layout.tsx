import { Link, useLocation } from "wouter";
import { Home, Compass, PlusSquare, Bell, MessageCircle, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useListNotifications, useListConversations, getListNotificationsQueryKey, getListConversationsQueryKey } from "@workspace/api-client-react";
import { Avatar } from "@/components/Avatar";

const navItems = [
  { href: "/feed", icon: Home, label: "Feed" },
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/create", icon: PlusSquare, label: "Créer" },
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
      <aside className="hidden md:flex flex-col w-64 h-screen sticky top-0 border-r border-border bg-sidebar p-4 gap-1">
        {/* Logo */}
        <Link href="/feed">
          <div className="flex items-center gap-3 px-3 py-4 mb-5 cursor-pointer group">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center relative flex-shrink-0"
              style={{ background: "linear-gradient(135deg, #ff2020, #000510, #00c8ff)" }}>
              <Zap className="w-5 h-5 text-white" fill="white" />
              <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity neon-blue-glow" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
                <span className="gradient-text">Quest</span><span className="text-white">Play</span>
              </span>
            </div>
          </div>
        </Link>

        {navItems.map(({ href, icon: Icon, label }) => {
          const badge = getBadge(href);
          const active = location === href || location.startsWith(href + "/");
          return (
            <Link key={href} href={href}>
              <div
                data-testid={`nav-${label.toLowerCase()}`}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer relative ${
                  active
                    ? "sidebar-neon-active text-primary font-semibold"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className={`w-5 h-5 flex-shrink-0 ${active ? "neon-text-blue" : ""}`} />
                <span className="text-sm">{label}</span>
                {badge ? (
                  <span className="ml-auto text-xs text-white rounded-full w-5 h-5 flex items-center justify-center font-bold text-[10px]"
                    style={{ background: "#ff2020", boxShadow: "0 0 8px rgba(255,26,26,0.6)" }}>
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </div>
            </Link>
          );
        })}

        {/* Profile */}
        {user && (
          <div className="mt-auto">
            <div className="border-t border-border mb-3" />
            <Link href={`/profile/${user.username}`}>
              <div
                data-testid="nav-profile"
                className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer ${
                  location.startsWith("/profile")
                    ? "sidebar-neon-active text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Avatar src={user.avatarUrl} name={user.displayName} size="xs" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate text-foreground">{user.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                </div>
              </div>
            </Link>
            {/* Watermark */}
            <p className="text-center text-[10px] text-muted-foreground/30 mt-3 select-none tracking-wide">
              ρσɯҽɾҽԃ Ⴆყ ᴠᴀʀɴᴏx✦ᴘʀɪᴍᴇ
            </p>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-screen pb-20 md:pb-0">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass border-t border-border z-50 flex items-center justify-around px-2 py-2"
        style={{ borderTopColor: "rgba(0,200,255,0.08)" }}>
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
                style={active ? { filter: "drop-shadow(0 0 6px rgba(0,200,255,0.7))" } : {}}
              >
                <Icon className="w-5 h-5" />
                {badge ? (
                  <span className="absolute top-0.5 right-0.5 text-[9px] text-white rounded-full w-3.5 h-3.5 flex items-center justify-center font-bold"
                    style={{ background: "#ff2020" }}>
                    {badge > 9 ? "9+" : badge}
                  </span>
                ) : null}
              </button>
            </Link>
          );
        })}
        {user && (
          <Link href={`/profile/${user.username}`}>
            <button data-testid="mobile-nav-profile" className={`p-1 rounded-xl transition-all ${location.startsWith("/profile") ? "ring-1" : ""}`}
              style={location.startsWith("/profile") ? { ringColor: "#00c8ff", boxShadow: "0 0 0 1px #00c8ff" } : {}}>
              <Avatar src={user.avatarUrl} name={user.displayName} size="xs" />
            </button>
          </Link>
        )}
      </nav>
    </div>
  );
}
