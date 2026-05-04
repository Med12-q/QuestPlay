import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { Avatar } from "@/components/Avatar";
import { useUpdateProfile, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { User, Link2, FileText, Globe, LogOut, Loader2, CheckCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function SettingsPage() {
  const [, setLocation] = useLocation();
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({ displayName: "", bio: "", avatarUrl: "", websiteUrl: "" });

  useEffect(() => {
    if (user) {
      setForm({
        displayName: user.displayName ?? "",
        bio: user.bio ?? "",
        avatarUrl: user.avatarUrl ?? "",
        websiteUrl: user.websiteUrl ?? "",
      });
    }
  }, [user]);

  const updateMutation = useUpdateProfile();

  if (!user) { setLocation("/"); return null; }

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      data: {
        displayName: form.displayName || undefined,
        bio: form.bio || null,
        avatarUrl: form.avatarUrl || null,
        websiteUrl: form.websiteUrl || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Profil mis a jour !", description: "Tes informations ont ete sauvegardees" });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
      onError: () => toast({ title: "Erreur", description: "Impossible de mettre a jour", variant: "destructive" })
    });
  };

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold gradient-text mb-6">Parametres</h1>

        {/* Avatar Preview */}
        <div className="flex items-center gap-4 p-4 bg-card border border-border rounded-2xl mb-6">
          <div className="story-ring p-[2px]">
            <Avatar src={form.avatarUrl || user.avatarUrl} name={user.displayName} size="lg" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{user.displayName}</p>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Nom affiché</label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                data-testid="input-displayName"
                value={form.displayName}
                onChange={e => update("displayName", e.target.value)}
                placeholder="Ton nom affiché"
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">URL Avatar</label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <input
                type="url"
                data-testid="input-avatar-url"
                value={form.avatarUrl}
                onChange={e => update("avatarUrl", e.target.value)}
                placeholder="https://exemple.com/avatar.jpg"
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Bio</label>
            <div className="relative">
              <FileText className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <textarea
                data-testid="input-bio"
                value={form.bio}
                onChange={e => update("bio", e.target.value)}
                placeholder="Parle-nous de toi..."
                rows={3}
                maxLength={160}
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none text-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground text-right">{form.bio.length}/160</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Site web</label>
            <div className="relative">
              <Link2 className="absolute left-3.5 top-3.5 w-5 h-5 text-muted-foreground" />
              <input
                type="url"
                data-testid="input-website"
                value={form.websiteUrl}
                onChange={e => update("websiteUrl", e.target.value)}
                placeholder="https://ton-site.com"
                className="w-full pl-11 pr-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            data-testid="button-save-profile"
            disabled={updateMutation.isPending}
            className="w-full py-3.5 rounded-xl gradient-primary text-white font-semibold text-base shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {updateMutation.isPending ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Sauvegarde...</>
            ) : (
              <><CheckCircle className="w-5 h-5" /> Sauvegarder</>
            )}
          </motion.button>
        </form>

        {/* Danger zone */}
        <div className="mt-8 p-4 bg-destructive/5 border border-destructive/20 rounded-2xl">
          <h3 className="font-semibold text-destructive mb-3">Zone de danger</h3>
          <button
            onClick={handleLogout}
            data-testid="button-logout"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors font-medium text-sm"
          >
            <LogOut className="w-4 h-4" /> Se deconnecter
          </button>
        </div>
      </div>
    </Layout>
  );
}
