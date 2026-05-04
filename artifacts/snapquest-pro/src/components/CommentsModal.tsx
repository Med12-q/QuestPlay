import { useState } from "react";
import { X, Send, Loader2 } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useGetPostComments, useCreateComment, getGetPostCommentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { formatRelativeTime } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface Comment {
  id: number;
  content: string;
  createdAt: string;
  author: { id: number; username: string; displayName: string; avatarUrl?: string | null; isVerified: boolean };
}

export function CommentsModal({ postId, onClose }: { postId: number; onClose: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [content, setContent] = useState("");

  const { data: comments = [], isLoading } = useGetPostComments(postId, {
    query: { queryKey: getGetPostCommentsQueryKey(postId) }
  });

  const createMutation = useCreateComment();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !user) return;
    createMutation.mutate({ postId, data: { content: content.trim() } }, {
      onSuccess: () => {
        setContent("");
        queryClient.invalidateQueries({ queryKey: getGetPostCommentsQueryKey(postId) });
      },
      onError: () => toast({ title: "Erreur", description: "Impossible d'ajouter le commentaire", variant: "destructive" })
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/70 flex items-end md:items-center justify-center p-0 md:p-4"
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      >
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          className="bg-card border border-border rounded-t-3xl md:rounded-3xl w-full md:max-w-lg h-[70vh] flex flex-col"
        >
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="font-semibold text-foreground">Commentaires</h2>
            <button onClick={onClose} data-testid="comments-close" className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {isLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (comments as Comment[]).length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-8">Aucun commentaire. Sois le premier !</p>
            ) : (
              (comments as Comment[]).map(c => (
                <div key={c.id} className="flex gap-3" data-testid={`comment-${c.id}`}>
                  <Avatar src={c.author.avatarUrl} name={c.author.displayName} size="xs" isVerified={c.author.isVerified} />
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-semibold text-foreground">{c.author.username}</span>{" "}
                      <span className="text-foreground/80">{c.content}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(c.createdAt)}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {user && (
            <form onSubmit={handleSubmit} className="p-4 border-t border-border flex gap-3 items-center">
              <Avatar src={user.avatarUrl} name={user.displayName} size="xs" />
              <input
                type="text"
                data-testid="input-comment"
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Ajouter un commentaire..."
                className="flex-1 bg-secondary border border-border rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
              <button
                type="submit"
                data-testid="button-submit-comment"
                disabled={!content.trim() || createMutation.isPending}
                className="p-2.5 rounded-xl gradient-primary text-white disabled:opacity-50 transition-all"
              >
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
