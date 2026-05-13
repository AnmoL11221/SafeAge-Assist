'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Heart, ArrowRight, User, Users, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';

type Role = 'elderly' | 'caregiver';
type Step = 'role' | 'info' | 'done';

function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<Step>(searchParams.get('role') ? 'info' : 'role');
  const [role, setRole] = useState<Role>((searchParams.get('role') as Role) || 'caregiver');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 1000));
      setStep('done');
    } catch {
      toast.error('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (step === 'done') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="w-16 h-16 bg-health-green-light rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Heart className="w-8 h-8 text-health-green" />
          </div>
          <h2 className="text-3xl font-bold text-foreground mb-3">Account created!</h2>
          <p className="text-muted-foreground mb-8">
            Welcome to SafeAge Assist, {form.name.split(' ')[0]}. Your care journey begins now.
          </p>
          <button
            onClick={() => router.push(role === 'elderly' ? '/elderly' : '/caregiver')}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-medium hover:bg-primary/90 transition-all"
          >
            Go to my dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="flex items-center gap-2.5 mb-10">
          <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-foreground text-lg">SafeAge Assist</span>
        </div>

        {step === 'role' && (
          <>
            <h1 className="text-3xl font-bold text-foreground mb-2">Create your account</h1>
            <p className="text-muted-foreground mb-10">Who are you signing up as?</p>

            <div className="grid grid-cols-1 gap-4 mb-8">
              {([
                { role: 'caregiver' as Role, icon: Users, title: 'Caregiver / Family Member', desc: 'Monitor loved ones, manage health alerts, and receive weekly reports.' },
                { role: 'elderly' as Role, icon: User, title: 'Elderly User', desc: 'Get medication reminders, voice check-ins, and emergency support.' },
              ]).map(({ role: r, icon: Icon, title, desc }) => (
                <button
                  key={r}
                  onClick={() => { setRole(r); setStep('info'); }}
                  className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all hover:border-primary/60 hover:shadow-sm ${
                    role === r ? 'border-primary bg-primary/5' : 'border-border bg-card'
                  }`}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    r === 'caregiver' ? 'bg-health-blue-light text-health-blue' : 'bg-health-green-light text-health-green'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-foreground mb-1">{title}</div>
                    <div className="text-sm text-muted-foreground">{desc}</div>
                  </div>
                </button>
              ))}
            </div>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/login" className="text-primary font-medium hover:text-primary/80">Sign in</Link>
            </p>
          </>
        )}

        {step === 'info' && (
          <>
            <button
              onClick={() => setStep('role')}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            <div className={`inline-flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-full mb-6 ${
              role === 'caregiver'
                ? 'bg-health-blue-light text-health-blue'
                : 'bg-health-green-light text-health-green'
            }`}>
              {role === 'caregiver' ? <Users className="w-4 h-4" /> : <User className="w-4 h-4" />}
              {role === 'caregiver' ? 'Caregiver account' : 'Elderly user account'}
            </div>

            <h1 className="text-3xl font-bold text-foreground mb-2">Your details</h1>
            <p className="text-muted-foreground mb-8">Set up your secure care account</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Full name</label>
                <input
                  name="name" value={form.name} onChange={handleChange} required
                  placeholder="e.g. Sarah Johnson"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Email address</label>
                <input
                  name="email" type="email" value={form.email} onChange={handleChange} required
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Phone (for alerts)</label>
                <input
                  name="phone" type="tel" value={form.phone} onChange={handleChange}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Password</label>
                  <input
                    name="password" type="password" value={form.password} onChange={handleChange} required
                    placeholder="Min. 8 characters"
                    className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Confirm</label>
                  <input
                    name="confirm" type="password" value={form.confirm} onChange={handleChange} required
                    placeholder="Repeat password"
                    className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                </div>
              </div>

              <button
                type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3.5 rounded-xl font-medium text-base hover:bg-primary/90 disabled:opacity-60 transition-all mt-2"
              >
                {loading
                  ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <><span>Create account</span><ArrowRight className="w-4 h-4" /></>
                }
              </button>
            </form>

            <p className="text-center text-xs text-muted-foreground mt-4">
              By creating an account you agree to our{' '}
              <a href="#" className="text-primary hover:underline">Terms of Service</a> and{' '}
              <a href="#" className="text-primary hover:underline">Privacy Policy</a>.
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}

export default function RegisterPageWrapper() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><span className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>}>
      <RegisterPage />
    </Suspense>
  );
}
