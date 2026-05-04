import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { Avatar } from "@/components/Avatar";
import { useGetTrendingPosts, useSearchExplore, useGetSuggestedUsers, useFollowUser, getGetTrendingPostsQueryKey, getGetSuggestedUsersQueryKey, getSearchExploreQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Loader2, TrendingUp, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { CommentsModal } from "@/components/CommentsModal";

export default function ExplorePage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);

  const { data: trending, isLoading: loadingTrending } = useGetTrendingPosts(
    { page: 1 },
    { query: { queryKey: getGetTrendingPostsQueryKey({ page: 1 }) } }
  );
  const { data: suggestedData = [] } = useGetSuggestedUsers({
    query: { queryKey: getGetSuggestedUsersQueryKey(), enabled: !!user }
  });
  const { data: searchData, isLoading: searching } = useSearchExplore(
    { q: query },
    { query: { queryKey: getSearchExploreQueryKey({ q: query }), enabled: query.length > 1 } }
  );

  const followMutation = useFollowUser();
  const trendingPosts = (trending as any)?.posts ?? [];
  const suggested = suggestedData as any[];
  const searchResults = searchData as any;

  const handleFollow = (username: string) => {
    followMutation.mutate({ username }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetSuggestedUsersQueryKey() })
    });
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold gradient-text mb-6">Explorer</h1>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="search"
            data-testid="input-search"
            value={query}
            onChange={e => { setQuery(e.target.value); setSearchActive(e.target.value.length > 0); }}
            placeholder="Chercher utilisateurs, photos..."
            className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
          />
        </div>

        {/* Search Results */}
        {searchActive && query.length > 1 && (
          <div className="mb-8">
            {searching ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <>
                {searchResults?.users?.length > 0 && (
                  <div className="mb-6">
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Utilisateurs</h2>
                    <div className="space-y-3">
                      {searchResults.users.map((u: any) => (
                        <div key={u.id} className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border" data-testid={`search-user-${u.id}`}>
                          <Avatar src={u.avatarUrl} name={u.displayName} size="sm" isVerified={u.isVerified} />
                          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setLocation(`/profile/${u.username}`)}>
                            <p className="font-semibold text-sm text-foreground truncate">{u.displayName}</p>
                            <p className="text-xs text-muted-foreground">@{u.username} · {u.followersCount} abonnes</p>
                          </div>
                          {user && user.username !== u.username && (
                            <button
                              onClick={() => handleFollow(u.username)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${u.isFollowing ? "bg-secondary text-foreground" : "gradient-primary text-white"}`}
                              data-testid={`button-follow-${u.id}`}
                            >
                              {u.isFollowing ? "Abonne" : "Suivre"}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {searchResults?.posts?.length > 0 && (
                  <div>
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Publications</h2>
                    <div className="grid grid-cols-3 gap-1">
                      {searchResults.posts.map((p: any) => (
                        <div
                          key={p.id}
                          className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setLocation(`/post/${p.id}`)}
                          data-testid={`search-post-${p.id}`}
                        >
                          <img src={p.imageUrl} alt={p.caption ?? ""} className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${p.id}/400/400`; }} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {!searchResults?.users?.length && !searchResults?.posts?.length && (
                  <p className="text-center text-muted-foreground text-sm py-8">Aucun resultat pour "{query}"</p>
                )}
              </>
            )}
          </div>
        )}

        {/* Suggested Users */}
        {!searchActive && suggested.length > 0 && (
          <div className="mb-8">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              <Users className="w-4 h-4" /> Suggestions
            </h2>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {suggested.slice(0, 8).map((u: any) => (
                <div key={u.id} className="flex-shrink-0 w-36 bg-card border border-border rounded-2xl p-4 flex flex-col items-center gap-2" data-testid={`suggested-user-${u.id}`}>
                  <Avatar src={u.avatarUrl} name={u.displayName} size="md" isVerified={u.isVerified} />
                  <div className="text-center min-w-0 w-full">
                    <p className="font-semibold text-xs text-foreground truncate">{u.displayName}</p>
                    <p className="text-xs text-muted-foreground truncate">@{u.username}</p>
                  </div>
                  {user && user.username !== u.username && (
                    <button
                      onClick={() => handleFollow(u.username)}
                      className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-all ${u.isFollowing ? "bg-secondary text-foreground" : "gradient-primary text-white"}`}
                      data-testid={`button-follow-suggested-${u.id}`}
                    >
                      {u.isFollowing ? "Abonne" : "Suivre"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trending Grid */}
        {!searchActive && (
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              <TrendingUp className="w-4 h-4" /> Tendances
            </h2>
            {loadingTrending ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {trendingPosts.map((p: any, i: number) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className={`relative overflow-hidden rounded-lg cursor-pointer group ${i % 5 === 0 ? "col-span-2 row-span-2" : ""}`}
                    style={{ aspectRatio: i % 5 === 0 ? "1" : "1" }}
                    onClick={() => setLocation(`/post/${p.id}`)}
                    data-testid={`trending-post-${p.id}`}
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.caption ?? ""}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${p.id}/400/400`; }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-all flex gap-3 text-white text-xs font-semibold">
                        <span>♥ {p.likesCount}</span>
                        <span>💬 {p.commentsCount}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {commentsPostId && <CommentsModal postId={commentsPostId} onClose={() => setCommentsPostId(null)} />}
    </Layout>
  );
}
