import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoading(true);
    try {
      await login(username, password);
      setLocation("/feed");
    } catch (err: any) {
      toast({ title: "Erreur de connexion", description: err?.message ?? "Identifiants incorrects", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background neon orbs */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #ff1a1a, transparent)" }} />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #00c8ff, transparent)" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-4 blur-3xl" style={{ background: "radial-gradient(circle, #ff1a1a 0%, transparent 40%, #00c8ff 70%, transparent 100%)" }} />
        {/* Grid scanlines */}
        <div className="absolute inset-0 scanlines opacity-50" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass rounded-3xl p-8 border border-white/5 gradient-border">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 relative"
              style={{ background: "linear-gradient(135deg, #ff2020, #000, #00c8ff)" }}
            >
              <Zap className="w-9 h-9 text-white" fill="white" />
              <div className="absolute inset-0 rounded-2xl neon-blue-glow opacity-60" />
            </motion.div>
            <h1 className="text-4xl font-black tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              <span className="gradient-text">Quest</span><span className="text-white">Play</span>
            </h1>
            <p className="text-muted-foreground mt-2 text-sm tracking-wide uppercase">Connexion</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-widest">Nom d'utilisateur</label>
              <input
                type="text"
                data-testid="input-username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="ton_username"
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                style={{ boxShadow: "none" }}
                onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.4), 0 0 12px rgba(0,200,255,0.1)"}
                onBlur={e => e.currentTarget.style.boxShadow = "none"}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-widest">Mot de passe</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  data-testid="input-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-secondary border border-border rounded-xl text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all pr-12"
                  style={{ boxShadow: "none" }}
                  onFocus={e => e.currentTarget.style.boxShadow = "0 0 0 1px rgba(0,200,255,0.4), 0 0 12px rgba(0,200,255,0.1)"}
                  onBlur={e => e.currentTarget.style.boxShadow = "none"}
                />
                <button type="button" onClick={() => setShowPass(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors">
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              data-testid="button-login"
              disabled={loading || !username || !password}
              className="w-full py-3.5 rounded-xl text-white font-bold text-base disabled:opacity-40 disabled:cursor-not-allowed transition-all mt-3 relative overflow-hidden"
              style={{ background: "linear-gradient(135deg, #ff2020 0%, #00c8ff 100%)" }}
            >
              <span className="relative z-10">{loading ? "Connexion..." : "SE CONNECTER"}</span>
              {!loading && <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity" style={{ background: "linear-gradient(135deg, #ff4040 0%, #00e0ff 100%)" }} />}
            </motion.button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Pas encore de compte ?{" "}
            <Link href="/register">
              <span className="font-semibold hover:opacity-80 transition-opacity cursor-pointer" style={{ color: "#00c8ff" }}>S'inscrire</span>
            </Link>
          </p>
        </div>

        {/* Watermark */}
        <p className="text-center text-xs text-muted-foreground/40 mt-5 tracking-wide select-none">
          ρσɯҽɾҽԃ Ⴆყ ᴠᴀʀɴᴏx✦ᴘʀɪᴍᴇ
        </p>
      </motion.div>
    </div>
  );
}
