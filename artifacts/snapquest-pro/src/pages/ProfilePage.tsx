import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { Layout } from "@/components/Layout";
import { Avatar } from "@/components/Avatar";
import { useGetUserProfile, useGetUserPosts, useFollowUser, getGetUserProfileQueryKey, getGetUserPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link2, Grid, Settings, Loader2, BookmarkIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";
import { CommentsModal } from "@/components/CommentsModal";

export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  const username = params.username;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);

  const { data: profile, isLoading: loadingProfile } = useGetUserProfile(username, {
    query: { queryKey: getGetUserProfileQueryKey(username), enabled: !!username }
  });
  const { data: postsData, isLoading: loadingPosts } = useGetUserPosts(username, {}, {
    query: { queryKey: getGetUserPostsQueryKey(username, {}), enabled: !!username }
  });

  const followMutation = useFollowUser();
  const profileData = profile as any;
  const posts = (postsData as any)?.posts ?? [];

  const handleFollow = () => {
    if (!profileData || !user) return;
    followMutation.mutate({ username: profileData.username }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
      }
    });
  };

  if (loadingProfile) {
    return (
      <Layout>
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      </Layout>
    );
  }

  if (!profileData) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-20 text-center px-4">
          <h3 className="text-lg font-semibold text-foreground mb-2">Utilisateur introuvable</h3>
          <p className="text-muted-foreground text-sm">Cet utilisateur n'existe pas</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Profile Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-start gap-6 mb-6">
            <div className="relative">
              <div className="story-ring p-[3px]">
                <Avatar src={profileData.avatarUrl} name={profileData.displayName} size="xl" className="ring-3 ring-background" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <h1 className="text-xl font-bold text-foreground">{profileData.username}</h1>
                {profileData.isVerified && (
                  <span className="px-2 py-0.5 rounded-full gradient-primary text-white text-xs font-semibold">Verifie</span>
                )}
              </div>

              <div className="flex gap-6 mb-4 text-center">
                <div>
                  <p className="font-bold text-foreground text-lg leading-tight">{profileData.postsCount}</p>
                  <p className="text-xs text-muted-foreground">publications</p>
                </div>
                <div>
                  <p className="font-bold text-foreground text-lg leading-tight">{profileData.followersCount}</p>
                  <p className="text-xs text-muted-foreground">abonnes</p>
                </div>
                <div>
                  <p className="font-bold text-foreground text-lg leading-tight">{profileData.followingCount}</p>
                  <p className="text-xs text-muted-foreground">abonnements</p>
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                {profileData.isOwnProfile ? (
                  <>
                    <button
                      onClick={() => setLocation("/settings")}
                      data-testid="button-edit-profile"
                      className="px-4 py-2 rounded-xl bg-secondary text-foreground text-sm font-semibold hover:bg-muted transition-colors flex items-center gap-1.5"
                    >
                      <Settings className="w-4 h-4" /> Modifier le profil
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleFollow}
                      data-testid="button-follow"
                      className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all ${profileData.isFollowing ? "bg-secondary text-foreground hover:bg-muted" : "gradient-primary text-white shadow-lg"}`}
                    >
                      {profileData.isFollowing ? "Abonne" : "Suivre"}
                    </button>
                    <button
                      data-testid="button-message"
                      className="px-4 py-2 rounded-xl bg-secondary text-foreground text-sm font-semibold hover:bg-muted transition-colors"
                    >
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Bio */}
          <div className="mb-4">
            <p className="font-semibold text-foreground text-sm">{profileData.displayName}</p>
            {profileData.bio && <p className="text-foreground/80 text-sm mt-1 leading-relaxed">{profileData.bio}</p>}
            {profileData.websiteUrl && (
              <a href={profileData.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-sm flex items-center gap-1 mt-1 hover:underline">
                <Link2 className="w-3.5 h-3.5" />{profileData.websiteUrl.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>

          {/* Tabs */}
          <div className="flex border-t border-border">
            <button className="flex-1 flex items-center justify-center gap-2 py-3 text-primary border-t-2 border-primary text-sm font-semibold">
              <Grid className="w-4 h-4" /> Publications
            </button>
            {profileData.isOwnProfile && (
              <button
                onClick={() => setLocation("/profile/me/saved")}
                className="flex-1 flex items-center justify-center gap-2 py-3 text-muted-foreground hover:text-foreground transition-colors text-sm"
              >
                <BookmarkIcon className="w-4 h-4" /> Sauvegardes
              </button>
            )}
          </div>
        </motion.div>

        {/* Posts Grid */}
        {loadingPosts ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl gradient-primary/20 flex items-center justify-center mb-3">
              <Grid className="w-8 h-8 text-primary" />
            </div>
            <p className="text-muted-foreground text-sm">Aucune publication</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {posts.map((p: any, i: number) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                className="aspect-square rounded-lg overflow-hidden cursor-pointer group relative"
                onClick={() => setCommentsPostId(p.id)}
                data-testid={`profile-post-${p.id}`}
              >
                <img
                  src={p.imageUrl}
                  alt={p.caption ?? ""}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${p.id}/400/400`; }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100">
                  <span className="text-white text-xs font-bold">♥ {p.likesCount}</span>
                  <span className="text-white text-xs font-bold">💬 {p.commentsCount}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      {commentsPostId && <CommentsModal postId={commentsPostId} onClose={() => setCommentsPostId(null)} />}
    </Layout>
  );
}
