import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Camera, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { register } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ username: "", displayName: "", email: "", password: "", bio: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.displayName || !form.email || !form.password) return;
    setLoading(true);
    try {
      await register({ username: form.username, displayName: form.displayName, email: form.email, password: form.password, bio: form.bio || undefined });
      setLocation("/feed");
    } catch (err: any) {
      toast({ title: "Erreur d'inscription", description: err?.message ?? "Une erreur s'est produite", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full opacity-20 blur-3xl" style={{ background: "radial-gradient(circle, hsl(265 75% 62%), transparent)" }} />
      <div className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full opacity-15 blur-3xl" style={{ background: "radial-gradient(circle, hsl(320 70% 60%), transparent)" }} />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="glass rounded-3xl p-8 border border-border/50">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-4 shadow-lg">
              <Camera className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold gradient-text">SnapQuest</h1>
            <p className="text-muted-foreground mt-1 text-sm">Rejoins la communaute</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">Nom d'utilisateur *</label>
                <input
                  type="text"
                  data-testid="input-username"
                  value={form.username}
                  onChange={e => update("username", e.target.value)}
                  placeholder="username"
                  className="w-full px-3 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">Nom affiché *</label>
                <input
                  type="text"
                  data-testid="input-displayName"
                  value={form.displayName}
                  onChange={e => update("displayName", e.target.value)}
                  placeholder="Ton Nom"
                  className="w-full px-3 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Email *</label>
              <input
                type="email"
                data-testid="input-email"
                value={form.email}
                onChange={e => update("email", e.target.value)}
                placeholder="toi@exemple.com"
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Mot de passe *</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  data-testid="input-password"
                  value={form.password}
                  onChange={e => update("password", e.target.value)}
                  placeholder="min. 6 caracteres"
                  className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all pr-12"
                />
                <button type="button" onClick={() => setShowPass(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Bio (optionnel)</label>
              <textarea
                data-testid="input-bio"
                value={form.bio}
                onChange={e => update("bio", e.target.value)}
                placeholder="Parle-nous de toi..."
                rows={2}
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none text-sm"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              data-testid="button-register"
              disabled={loading || !form.username || !form.displayName || !form.email || !form.password}
              className="w-full py-3 rounded-xl gradient-primary text-white font-semibold text-base shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-2"
            >
              {loading ? "Inscription..." : "Creer mon compte"}
            </motion.button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Deja un compte ?{" "}
            <Link href="/">
              <span className="text-primary font-semibold hover:text-primary/80 transition-colors cursor-pointer">Se connecter</span>
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
