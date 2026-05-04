import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { StoryBar } from "@/components/StoryBar";
import { PostCard } from "@/components/PostCard";
import { useGetFeed, getGetFeedQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { Loader2, Users } from "lucide-react";
import { motion } from "framer-motion";
import { CommentsModal } from "@/components/CommentsModal";

export default function FeedPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetFeed(
    { page: 1, limit: 20 },
    { query: { queryKey: getGetFeedQueryKey({ page: 1, limit: 20 }), enabled: !!user } }
  );

  const posts = (data as any)?.posts ?? [];
  const hasMore = (data as any)?.hasMore ?? false;

  if (!user) { setLocation("/"); return null; }

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-6">
        {/* Stories */}
        <div className="mb-6 -mx-4">
          <StoryBar />
        </div>

        {/* Posts */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-20 h-20 rounded-2xl gradient-primary/20 flex items-center justify-center mb-4">
              <Users className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Ton feed est vide</h3>
            <p className="text-muted-foreground text-sm mb-4">Suis des utilisateurs pour voir leurs publications</p>
            <button
              onClick={() => setLocation("/explore")}
              className="px-6 py-2.5 rounded-xl gradient-primary text-white font-semibold text-sm shadow-lg"
              data-testid="button-explore"
            >
              Explorer
            </button>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {posts.map((post: any) => (
              <PostCard key={post.id} post={post} onCommentsClick={setCommentsPostId} />
            ))}
            {hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setPage(p => p + 1)}
                  className="px-6 py-2.5 rounded-xl bg-secondary text-foreground font-medium text-sm hover:bg-muted transition-colors"
                  data-testid="button-load-more"
                >
                  Voir plus
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {commentsPostId && (
        <CommentsModal postId={commentsPostId} onClose={() => setCommentsPostId(null)} />
      )}
    </Layout>
  );
}
