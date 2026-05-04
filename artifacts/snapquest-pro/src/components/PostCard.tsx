import { useState } from "react";
import { Link } from "wouter";
import { Heart, MessageCircle, Bookmark, Share2, MoreHorizontal, MapPin } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { formatRelativeTime } from "@/lib/utils";
import { useLikePost, useSavePost, getGetFeedQueryKey, getGetPostQueryKey, getGetTrendingPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";

interface Post {
  id: number;
  imageUrl: string;
  caption?: string | null;
  location?: string | null;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl?: string | null;
    isVerified: boolean;
    isFollowing: boolean;
    followersCount: number;
  };
  createdAt: string;
}

export function PostCard({ post, onCommentsClick }: { post: Post; onCommentsClick?: (postId: number) => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [localLiked, setLocalLiked] = useState(post.isLiked);
  const [localLikes, setLocalLikes] = useState(post.likesCount);
  const [localSaved, setLocalSaved] = useState(post.isSaved);
  const [showHeart, setShowHeart] = useState(false);
  const [tapTimer, setTapTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const likeMutation = useLikePost();
  const saveMutation = useSavePost();

  const handleLike = () => {
    if (!user) { toast({ title: "Connexion requise", description: "Connectez-vous pour liker" }); return; }
    const newLiked = !localLiked;
    setLocalLiked(newLiked);
    setLocalLikes(prev => prev + (newLiked ? 1 : -1));
    likeMutation.mutate({ postId: post.id }, {
      onSuccess: (data: any) => {
        setLocalLiked(data.liked);
        setLocalLikes(data.likesCount);
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(post.id) });
      },
      onError: () => {
        setLocalLiked(post.isLiked);
        setLocalLikes(post.likesCount);
      }
    });
  };

  const handleDoubleTap = () => {
    if (tapTimer) {
      clearTimeout(tapTimer);
      setTapTimer(null);
      if (!localLiked) {
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 1000);
        handleLike();
      }
    } else {
      const timer = setTimeout(() => setTapTimer(null), 300);
      setTapTimer(timer);
    }
  };

  const handleSave = () => {
    if (!user) return;
    setLocalSaved(prev => !prev);
    saveMutation.mutate({ postId: post.id }, {
      onSuccess: (data: any) => setLocalSaved(data.saved),
      onError: () => setLocalSaved(post.isSaved),
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-2xl overflow-hidden"
      data-testid={`post-card-${post.id}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <Link href={`/profile/${post.author.username}`}>
          <div className="flex items-center gap-3 cursor-pointer">
            <Avatar src={post.author.avatarUrl} name={post.author.displayName} size="sm" isVerified={post.author.isVerified} />
            <div>
              <p className="text-sm font-semibold text-foreground leading-tight">{post.author.displayName}</p>
              {post.location && (
                <p className="text-xs text-muted-foreground flex items-center gap-0.5 leading-tight">
                  <MapPin className="w-2.5 h-2.5" />{post.location}
                </p>
              )}
            </div>
          </div>
        </Link>
        <button data-testid={`post-more-${post.id}`} className="text-muted-foreground hover:text-foreground transition-colors p-1">
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      {/* Image */}
      <div className="relative cursor-pointer select-none" onClick={handleDoubleTap}>
        <img
          src={post.imageUrl}
          alt={post.caption ?? "Post"}
          className="w-full max-h-[600px] object-cover"
          data-testid={`post-image-${post.id}`}
          onError={(e) => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${post.id}/800/600`; }}
        />
        <AnimatePresence>
          {showHeart && (
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 1.4, opacity: 1 }}
              exit={{ scale: 1.8, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <Heart className="w-24 h-24 text-destructive fill-destructive drop-shadow-2xl" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Actions */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1">
            <motion.button
              whileTap={{ scale: 0.85 }}
              data-testid={`post-like-${post.id}`}
              onClick={handleLike}
              className={`p-2 rounded-xl transition-colors ${localLiked ? "text-destructive" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Heart className={`w-6 h-6 ${localLiked ? "fill-current" : ""}`} />
            </motion.button>
            <button
              data-testid={`post-comment-${post.id}`}
              onClick={() => onCommentsClick?.(post.id)}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground transition-colors"
            >
              <MessageCircle className="w-6 h-6" />
            </button>
            <button className="p-2 rounded-xl text-muted-foreground hover:text-foreground transition-colors">
              <Share2 className="w-6 h-6" />
            </button>
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            data-testid={`post-save-${post.id}`}
            onClick={handleSave}
            className={`p-2 rounded-xl transition-colors ${localSaved ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Bookmark className={`w-6 h-6 ${localSaved ? "fill-current" : ""}`} />
          </motion.button>
        </div>

        {localLikes > 0 && (
          <p className="text-sm font-semibold text-foreground mb-1">{localLikes.toLocaleString()} j'aime</p>
        )}

        {post.caption && (
          <p className="text-sm text-foreground leading-relaxed mb-1">
            <Link href={`/profile/${post.author.username}`}>
              <span className="font-semibold cursor-pointer hover:text-primary transition-colors">{post.author.username}</span>
            </Link>{" "}
            {post.caption}
          </p>
        )}

        {post.commentsCount > 0 && (
          <button
            onClick={() => onCommentsClick?.(post.id)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            data-testid={`post-view-comments-${post.id}`}
          >
            Voir les {post.commentsCount} commentaires
          </button>
        )}

        <p className="text-xs text-muted-foreground mt-1">{formatRelativeTime(post.createdAt)}</p>
      </div>
    </motion.article>
  );
}
