'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Heart, Shield, Bell, Mic, Users, Activity,
  ChevronRight, Star, ArrowRight, CheckCircle2
} from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] },
  }),
};

const features = [
  {
    icon: Activity,
    color: 'bg-health-blue-light text-health-blue',
    title: 'Real-Time Health Monitoring',
    desc: 'Continuous tracking of heart rate, blood pressure, glucose, and oxygen levels with instant anomaly detection.',
  },
  {
    icon: Bell,
    color: 'bg-health-green-light text-health-green',
    title: 'Smart Medication Reminders',
    desc: 'AI-powered medication schedules with adherence tracking and automatic caregiver alerts for missed doses.',
  },
  {
    icon: Shield,
    color: 'bg-health-amber-light text-health-amber',
    title: 'Emergency Response',
    desc: 'One-touch SOS with fall detection, automatic caregiver notification, and incident logging.',
  },
  {
    icon: Mic,
    color: 'bg-health-purple-light text-health-purple',
    title: 'Voice AI Companion',
    desc: 'Natural voice conversations for wellness check-ins, medication reminders, and emotional support.',
  },
  {
    icon: Users,
    color: 'bg-health-blue-light text-health-blue',
    title: 'Caregiver Dashboard',
    desc: 'Live patient status, alert feeds, and weekly AI-generated health summaries for remote caregiving.',
  },
  {
    icon: Heart,
    color: 'bg-health-red-light text-health-red',
    title: 'Long-Term Memory',
    desc: 'AI remembers health patterns, preferences, and history to provide increasingly personalized care.',
  },
];

const testimonials = [
  {
    quote: "SafeAge Assist has given me peace of mind knowing my mother is being monitored 24/7.",
    author: "Sarah J.",
    role: "Daughter & Caregiver",
    rating: 5,
  },
  {
    quote: "The voice assistant is so natural and kind. It reminds me of my medications without feeling intrusive.",
    author: "Margaret T.",
    role: "Elderly User, Age 74",
    rating: 5,
  },
  {
    quote: "As a physician, I'm impressed by the health data quality and the AI's clinical accuracy.",
    author: "Dr. Michael R.",
    role: "Geriatric Specialist",
    rating: 5,
  },
];

const stats = [
  { value: '94%', label: 'Medication adherence improvement' },
  { value: '3.2×', label: 'Faster emergency response' },
  { value: '10k+', label: 'Patients monitored daily' },
  { value: '99.8%', label: 'System uptime' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-foreground text-lg">SafeAge Assist</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How It Works</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Stories</a>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-4 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="text-sm font-medium bg-primary text-primary-foreground px-4 py-2 rounded-xl hover:bg-primary/90 transition-colors"
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-24 px-6">
        <div className="absolute inset-0 gradient-health opacity-60 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div
            initial="hidden" animate="visible" variants={fadeUp}
            className="inline-flex items-center gap-2 bg-health-green-light text-health-green text-sm font-medium px-4 py-1.5 rounded-full mb-8"
          >
            <span className="w-1.5 h-1.5 bg-health-green rounded-full animate-pulse" />
            Trusted by 10,000+ families worldwide
          </motion.div>

          <motion.h1
            initial="hidden" animate="visible" custom={1} variants={fadeUp}
            className="text-5xl md:text-6xl font-bold text-foreground leading-tight mb-6"
          >
            Caring intelligence for{' '}
            <span className="text-primary">every loved one</span>
          </motion.h1>

          <motion.p
            initial="hidden" animate="visible" custom={2} variants={fadeUp}
            className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            SafeAge Assist is an autonomous AI care platform that monitors health,
            manages medications, detects emergencies, and supports elderly loved ones —
            24 hours a day, with the warmth of a dedicated caregiver.
          </motion.p>

          <motion.div
            initial="hidden" animate="visible" custom={3} variants={fadeUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              href="/register?role=caregiver"
              className="group flex items-center gap-2 bg-primary text-primary-foreground px-7 py-3.5 rounded-2xl font-medium text-base hover:bg-primary/90 transition-all shadow-sm hover:shadow-md"
            >
              Start as Caregiver
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/register?role=elderly"
              className="flex items-center gap-2 bg-card border border-border text-foreground px-7 py-3.5 rounded-2xl font-medium text-base hover:bg-secondary/60 transition-all"
            >
              I'm an Elderly User
            </Link>
          </motion.div>

          <motion.div
            initial="hidden" animate="visible" custom={4} variants={fadeUp}
            className="mt-10 flex items-center justify-center gap-6 text-sm text-muted-foreground"
          >
            {['Free to start', 'No credit card required', 'HIPAA compliant'].map((item) => (
              <div key={item} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-health-green" />
                <span>{item}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Dashboard preview */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative max-w-5xl mx-auto mt-16"
        >
          <div className="bg-card rounded-3xl border border-border shadow-card-hover overflow-hidden">
            <div className="bg-secondary/50 border-b border-border px-6 py-3 flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-health-red/60" />
                <div className="w-3 h-3 rounded-full bg-health-amber/60" />
                <div className="w-3 h-3 rounded-full bg-health-green/60" />
              </div>
              <div className="flex-1 mx-4">
                <div className="bg-background rounded-lg px-3 py-1 text-xs text-muted-foreground text-center w-fit mx-auto">
                  safeage.assist/caregiver
                </div>
              </div>
            </div>
            <DashboardPreview />
          </div>
        </motion.div>
      </section>

      {/* Stats */}
      <section className="py-16 px-6 bg-primary">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i} variants={fadeUp}
              className="text-center"
            >
              <div className="text-4xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-sm text-primary-foreground/70">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="text-center mb-16"
          >
            <div className="section-label mb-3">Platform Features</div>
            <h2 className="text-4xl font-bold text-foreground mb-4">Everything a caregiver needs</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Six specialized AI agents work together to provide comprehensive, round-the-clock care.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.5} variants={fadeUp}
                  className="card-surface p-6 hover:shadow-card-hover transition-shadow duration-300"
                >
                  <div className={`w-10 h-10 rounded-xl ${feature.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 px-6 bg-secondary/30">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="text-center mb-16"
          >
            <div className="section-label mb-3">How It Works</div>
            <h2 className="text-4xl font-bold text-foreground mb-4">A day with SafeAge Assist</h2>
          </motion.div>
          <div className="space-y-6">
            {[
              { time: '7:30 AM', title: 'Gentle morning check-in', desc: 'Voice assistant greets Margaret by name, checks her sleep quality, and reminds her about morning medications.' },
              { time: '8:00 AM', title: 'Medication reminder', desc: 'Smart reminder sent to her phone and voice assistant. Once acknowledged, adherence is recorded automatically.' },
              { time: '10:15 AM', title: 'Health vitals logged', desc: 'Heart rate 72 bpm, SpO₂ 97%, blood pressure 124/80. All within normal range. No alerts triggered.' },
              { time: '2:30 PM', title: 'Activity check', desc: 'Motion sensors detect no movement for 45 minutes. AI gently checks in via voice. Margaret is napping — logged as rest.' },
              { time: '6:00 PM', title: 'Caregiver update sent', desc: "Daughter Sarah receives an automated daily summary. All metrics normal. Today's medication adherence: 100%." },
            ].map((step, i) => (
              <motion.div
                key={step.time}
                initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.3} variants={fadeUp}
                className="flex gap-5 card-surface p-5"
              >
                <div className="flex-shrink-0 text-right w-20">
                  <span className="text-sm font-semibold text-primary">{step.time}</span>
                </div>
                <div className="w-px bg-border self-stretch" />
                <div>
                  <div className="font-semibold text-foreground mb-1">{step.title}</div>
                  <div className="text-sm text-muted-foreground">{step.desc}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="text-center mb-16"
          >
            <div className="section-label mb-3">Testimonials</div>
            <h2 className="text-4xl font-bold text-foreground mb-4">Trusted by families</h2>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.author}
                initial="hidden" whileInView="visible" viewport={{ once: true }} custom={i * 0.5} variants={fadeUp}
                className="card-surface p-6"
              >
                <div className="flex mb-4">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-health-amber fill-health-amber" />
                  ))}
                </div>
                <p className="text-foreground mb-5 leading-relaxed">"{t.quote}"</p>
                <div>
                  <div className="font-semibold text-foreground text-sm">{t.author}</div>
                  <div className="text-muted-foreground text-xs mt-0.5">{t.role}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <motion.div
          initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
          className="max-w-3xl mx-auto text-center card-surface p-12 gradient-health"
        >
          <Heart className="w-12 h-12 text-primary mx-auto mb-6" />
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Give your loved one the care they deserve
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Set up in minutes. No complex equipment needed. Just compassionate AI care, every day.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-2xl font-medium text-base hover:bg-primary/90 transition-all shadow-sm"
          >
            Start free today <ChevronRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
              <Heart className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-foreground">SafeAge Assist</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2025 SafeAge Assist. Caring for every life, every day.
          </p>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function DashboardPreview() {
  return (
    <div className="p-6 grid grid-cols-12 gap-4 min-h-64">
      {/* Sidebar */}
      <div className="col-span-2 space-y-3">
        <div className="bg-secondary rounded-xl p-3 space-y-2">
          {['Dashboard', 'Patients', 'Alerts', 'Reports'].map((item, i) => (
            <div
              key={item}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${i === 0 ? 'bg-primary text-white' : 'text-muted-foreground'}`}
            >
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="col-span-10 space-y-4">
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Patients', value: '4', color: 'text-primary' },
            { label: 'Active Alerts', value: '3', color: 'text-health-red' },
            { label: 'Adherence', value: '87%', color: 'text-health-green' },
            { label: 'Health Score', value: '82', color: 'text-health-amber' },
          ].map((m) => (
            <div key={m.label} className="bg-card rounded-xl border border-border p-3">
              <div className="text-xs text-muted-foreground mb-1">{m.label}</div>
              <div className={`text-xl font-bold ${m.color}`}>{m.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-card rounded-xl border border-border p-3">
            <div className="text-xs font-semibold text-muted-foreground mb-2">PATIENTS</div>
            {['Margaret T.', 'Robert C.'].map((name, i) => (
              <div key={name} className="flex items-center gap-2 py-1.5">
                <div className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-health-green' : 'bg-health-amber'}`} />
                <span className="text-xs text-foreground">{name}</span>
              </div>
            ))}
          </div>
          <div className="bg-card rounded-xl border border-border p-3">
            <div className="text-xs font-semibold text-muted-foreground mb-2">RECENT ALERTS</div>
            <div className="text-xs text-health-red py-1.5">⚠ Low SpO₂ — Robert C.</div>
            <div className="text-xs text-health-amber py-1.5">• Missed medication — Harold P.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
