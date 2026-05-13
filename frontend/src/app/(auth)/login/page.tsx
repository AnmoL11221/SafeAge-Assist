'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, Eye, EyeOff, ArrowRight, User, Users } from 'lucide-react';
import { toast } from 'sonner';

type Role = 'elderly' | 'caregiver';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('caregiver');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      toast.success('Welcome back!');
      router.push(role === 'elderly' ? '/elderly' : '/caregiver');
    } catch {
      toast.error('Invalid email or password.');
    } finally {
      setLoading(false);
    }
  }

  const demoCredentials = {
    elderly: { email: 'margaret@safeage.care', password: 'demo1234' },
    caregiver: { email: 'sarah@safeage.care', password: 'demo1234' },
  };

  function fillDemo() {
    setEmail(demoCredentials[role].email);
    setPassword(demoCredentials[role].password);
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 gradient-health p-12 flex-col justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" />
          </div>
          <span className="font-semibold text-foreground text-xl">SafeAge Assist</span>
        </div>

        <div>
          <blockquote className="text-2xl font-medium text-foreground leading-relaxed mb-6">
            "SafeAge Assist gave me peace of mind I didn't know I was missing. Knowing mom is
            being watched over lets our whole family breathe easier."
          </blockquote>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm">Sarah Johnson</div>
              <div className="text-muted-foreground text-xs">Family Caregiver, Chicago</div>
            </div>
          </div>
        </div>

        <div className="flex gap-8 text-sm text-muted-foreground">
          <div><span className="font-bold text-foreground text-lg">10k+</span><br />Patients</div>
          <div><span className="font-bold text-foreground text-lg">99.8%</span><br />Uptime</div>
          <div><span className="font-bold text-foreground text-lg">94%</span><br />Adherence</div>
        </div>
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-foreground text-lg">SafeAge Assist</span>
          </div>

          <h1 className="text-3xl font-bold text-foreground mb-2">Welcome back</h1>
          <p className="text-muted-foreground mb-8">Sign in to your care account</p>

          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3 mb-8 p-1 bg-secondary rounded-2xl">
            {(['caregiver', 'elderly'] as Role[]).map((r) => {
              const Icon = r === 'caregiver' ? Users : User;
              const labels = { caregiver: 'Caregiver', elderly: 'Elderly User' };
              return (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                    role === r
                      ? 'bg-card shadow-sm text-foreground border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {labels[r]}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={demoCredentials[role].email}
                required
                className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-foreground">Password</label>
                <a href="#" className="text-sm text-primary hover:text-primary/80 transition-colors">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full px-4 py-3 pr-12 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground text-base focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3.5 rounded-xl font-medium text-base hover:bg-primary/90 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Sign in <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          <button
            onClick={fillDemo}
            className="w-full mt-3 py-3 rounded-xl text-sm text-muted-foreground border border-dashed border-border hover:border-primary/40 hover:text-foreground transition-all"
          >
            Try demo — {role === 'caregiver' ? 'Caregiver' : 'Elderly'} account
          </button>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Don't have an account?{' '}
            <Link href="/register" className="text-primary font-medium hover:text-primary/80 transition-colors">
              Create one
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
