import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Zap } from "lucide-react";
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

  const inputClass = "w-full px-3 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:outline-none transition-all";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #00c8ff, transparent)" }} />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #ff1a1a, transparent)" }} />
        <div className="absolute inset-0 scanlines opacity-40" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass rounded-3xl p-8 border border-white/5 gradient-border">
          <div className="flex flex-col items-center mb-7">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3 relative"
              style={{ background: "linear-gradient(135deg, #ff2020, #000, #00c8ff)" }}
            >
              <Zap className="w-7 h-7 text-white" fill="white" />
            </motion.div>
            <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              <span className="gradient-text">Quest</span><span className="text-white">Play</span>
            </h1>
            <p className="text-muted-foreground mt-1 text-xs tracking-widest uppercase">Créer un compte</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Username *</label>
                <input type="text" data-testid="input-username" value={form.username} onChange={e => update("username", e.target.value)} placeholder="username" className={inputClass}
                  onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.5), 0 0 12px rgba(0,200,255,0.1)"}
                  onBlur={e => e.currentTarget.style.boxShadow = "none"} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Nom affiché *</label>
                <input type="text" data-testid="input-displayName" value={form.displayName} onChange={e => update("displayName", e.target.value)} placeholder="Ton Nom" className={inputClass}
                  onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.5), 0 0 12px rgba(0,200,255,0.1)"}
                  onBlur={e => e.currentTarget.style.boxShadow = "none"} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Email *</label>
              <input type="email" data-testid="input-email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="toi@exemple.com"
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none transition-all"
                onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.5), 0 0 12px rgba(0,200,255,0.1)"}
                onBlur={e => e.currentTarget.style.boxShadow = "none"} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Mot de passe *</label>
              <div className="relative">
                <input type={showPass ? "text" : "password"} data-testid="input-password" value={form.password} onChange={e => update("password", e.target.value)} placeholder="min. 6 caractères"
                  className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none transition-all pr-12"
                  onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.5), 0 0 12px rgba(0,200,255,0.1)"}
                  onBlur={e => e.currentTarget.style.boxShadow = "none"} />
                <button type="button" onClick={() => setShowPass(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Bio (optionnel)</label>
              <textarea data-testid="input-bio" value={form.bio} onChange={e => update("bio", e.target.value)} placeholder="Parle-nous de toi..." rows={2}
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none transition-all resize-none text-sm"
                onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.5), 0 0 12px rgba(0,200,255,0.1)"}
                onBlur={e => e.currentTarget.style.boxShadow = "none"} />
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              data-testid="button-register"
              disabled={loading || !form.username || !form.displayName || !form.email || !form.password}
              className="w-full py-3.5 rounded-xl text-white font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-1"
              style={{ background: "linear-gradient(135deg, #ff2020 0%, #00c8ff 100%)" }}
            >
              {loading ? "INSCRIPTION..." : "CRÉER MON COMPTE"}
            </motion.button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-5">
            Déjà un compte ?{" "}
            <Link href="/">
              <span className="font-semibold hover:opacity-80 transition-opacity cursor-pointer" style={{ color: "#00c8ff" }}>Se connecter</span>
            </Link>
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground/40 mt-5 tracking-wide select-none">
          ρσɯҽɾҽԃ Ⴆყ ᴠᴀʀɴᴏx✦ᴘʀɪᴍᴇ
        </p>
      </motion.div>
    </div>
  );
}
