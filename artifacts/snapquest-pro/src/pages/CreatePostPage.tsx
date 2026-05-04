import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { useCreatePost, getGetFeedQueryKey, getGetUserPostsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, MapPin, FileText, Loader2, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function CreatePostPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [location, setPostLocation] = useState("");
  const [preview, setPreview] = useState(false);

  const createMutation = useCreatePost();

  if (!user) { setLocation("/"); return null; }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) { toast({ title: "Image requise", description: "Ajoute une URL d'image", variant: "destructive" }); return; }
    createMutation.mutate({ data: { imageUrl: imageUrl.trim(), caption: caption || undefined, location: location || undefined } }, {
      onSuccess: () => {
        toast({ title: "Publication partagee !", description: "Ta photo est maintenant visible" });
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUserPostsQueryKey(user.username, {}) });
        setLocation("/feed");
      },
      onError: () => toast({ title: "Erreur", description: "Impossible de publier", variant: "destructive" })
    });
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold gradient-text mb-6">Nouvelle publication</h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Image URL */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              URL de l'image *
            </label>
            <div className="relative">
              <ImagePlus className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <input
                type="url"
                data-testid="input-image-url"
                value={imageUrl}
                onChange={e => { setImageUrl(e.target.value); setPreview(false); }}
                placeholder="https://exemple.com/image.jpg"
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
            {imageUrl && (
              <button type="button" onClick={() => setPreview(true)} className="mt-2 text-xs text-primary hover:text-primary/80 font-medium transition-colors">
                Previsualiser
              </button>
            )}
          </div>

          {/* Preview */}
          {preview && imageUrl && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="rounded-2xl overflow-hidden bg-secondary border border-border"
            >
              <img
                src={imageUrl}
                alt="Preview"
                className="w-full max-h-80 object-contain"
                onError={(e) => { toast({ title: "URL invalide", description: "L'image ne peut pas etre chargee", variant: "destructive" }); setPreview(false); }}
              />
            </motion.div>
          )}

          {/* Caption */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Legende
            </label>
            <div className="relative">
              <FileText className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <textarea
                data-testid="input-caption"
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="Dis quelque chose sur ta photo..."
                rows={4}
                maxLength={2200}
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none text-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground text-right mt-1">{caption.length}/2200</p>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Localisation
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                data-testid="input-location"
                value={location}
                onChange={e => setPostLocation(e.target.value)}
                placeholder="Ajoute un lieu..."
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
          </div>

          {/* Submit */}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            data-testid="button-publish"
            disabled={!imageUrl.trim() || createMutation.isPending}
            className="w-full py-3.5 rounded-xl gradient-primary text-white font-semibold text-base shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {createMutation.isPending ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Publication en cours...</>
            ) : (
              <><CheckCircle className="w-5 h-5" /> Publier</>
            )}
          </motion.button>
        </form>
      </div>
    </Layout>
  );
}
