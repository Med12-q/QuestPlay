import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { PostCard } from "@/components/PostCard";
import { CommentsModal } from "@/components/CommentsModal";
import { useGetPost, getGetPostQueryKey } from "@workspace/api-client-react";
import { Loader2, ArrowLeft } from "lucide-react";

export default function PostDetailPage() {
  const params = useParams<{ postId: string }>();
  const postId = Number(params.postId);
  const [, setLocation] = useLocation();
  const [showComments, setShowComments] = useState(false);

  const { data: post, isLoading } = useGetPost(postId, {
    query: { queryKey: getGetPostQueryKey(postId), enabled: !!postId }
  });

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <button onClick={() => setLocation(-1 as any)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors" data-testid="button-back">
          <ArrowLeft className="w-5 h-5" /> Retour
        </button>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : post ? (
          <PostCard post={post as any} onCommentsClick={() => setShowComments(true)} />
        ) : (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Publication introuvable</p>
          </div>
        )}

        {showComments && <CommentsModal postId={postId} onClose={() => setShowComments(false)} />}
      </div>
    </Layout>
  );
}
