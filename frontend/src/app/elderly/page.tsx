'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Heart, Droplets, Wind, Zap, CheckCircle2, Clock,
  Mic, Phone, AlertTriangle, Sun, Moon, Sunset,
  ChevronRight, Activity, Shield
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockElderlyUser, mockPatients } from '@/lib/mock-data';
import { getGreeting, getHealthStatus, cn } from '@/lib/utils';
import Link from 'next/link';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

function getTimeIcon() {
  const h = new Date().getHours();
  if (h < 12) return Sun;
  if (h < 18) return Sunset;
  return Moon;
}

export default function ElderlyDashboard() {
  const [sosPressed, setSosPressed] = useState(false);
  const patient = mockPatients[0];
  const health = patient.latestHealth!;
  const TimeIcon = getTimeIcon();
  const today = format(new Date(), 'EEEE, MMMM d');

  const takenCount = patient.medications.reduce((acc, m) => acc + m.taken.filter(Boolean).length, 0);
  const totalCount = patient.medications.reduce((acc, m) => acc + m.taken.length, 0);
  const adherence = Math.round((takenCount / totalCount) * 100);

  function handleSOS() {
    setSosPressed(true);
    toast.error('Emergency alert sent to your caregiver!', {
      duration: 5000,
      description: 'Sarah Johnson has been notified and will contact you shortly.',
    });
    setTimeout(() => setSosPressed(false), 3000);
  }

  const vitals = [
    {
      icon: Heart,
      label: 'Heart Rate',
      value: health.heartRate,
      unit: 'bpm',
      status: getHealthStatus(health.heartRate, 'heartRate'),
      color: 'text-health-red',
      bg: 'bg-health-red-light',
    },
    {
      icon: Activity,
      label: 'Blood Pressure',
      value: health.bloodPressure.replace(' mmHg', ''),
      unit: 'mmHg',
      status: health.bloodPressureAboveThreshold ? 'warning' : 'normal',
      color: 'text-health-blue',
      bg: 'bg-health-blue-light',
    },
    {
      icon: Droplets,
      label: 'Glucose',
      value: health.glucoseLevel,
      unit: 'mg/dL',
      status: getHealthStatus(health.glucoseLevel, 'glucose'),
      color: 'text-health-amber',
      bg: 'bg-health-amber-light',
    },
    {
      icon: Wind,
      label: 'SpO₂',
      value: health.oxygenSaturation,
      unit: '%',
      status: getHealthStatus(health.oxygenSaturation, 'spo2'),
      color: 'text-health-green',
      bg: 'bg-health-green-light',
    },
  ];

  return (
    <div className="elderly-view p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Greeting */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <TimeIcon className="w-4 h-4" />
            <span>{today}</span>
          </div>
        </div>
        <h1 className="text-elderly-3xl font-bold text-foreground">
          {getGreeting()}, {mockElderlyUser.name}
        </h1>
        <p className="text-muted-foreground mt-1 text-elderly-base">
          You're doing well today. Here's your care summary.
        </p>
      </motion.div>

      {/* Today's Medications */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card className="overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-elderly-lg flex items-center gap-2">
                <div className="w-8 h-8 bg-health-blue-light rounded-xl flex items-center justify-center">
                  <Zap className="w-4 h-4 text-health-blue" />
                </div>
                Today's Medications
              </CardTitle>
              <Badge variant={adherence >= 85 ? 'success' : 'warning'} className="text-sm px-3 py-1">
                {takenCount}/{totalCount} taken
              </Badge>
            </div>
            <Progress
              value={adherence}
              color={adherence >= 85 ? 'bg-health-green' : adherence >= 65 ? 'bg-health-amber' : 'bg-health-red'}
              className="h-2 mt-2"
            />
          </CardHeader>
          <CardContent className="space-y-3">
            {patient.medications.map((med, idx) => {
              const allTaken = med.taken.every(Boolean);
              const noneTaken = med.taken.every((t) => !t);
              return (
                <div
                  key={med.name}
                  className={cn(
                    'flex items-center justify-between p-4 rounded-xl border transition-all',
                    allTaken
                      ? 'bg-health-green-light border-health-green/20'
                      : 'bg-card border-border'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0',
                      allTaken ? 'bg-health-green/20' : 'bg-secondary'
                    )}>
                      💊
                    </div>
                    <div>
                      <div className="font-semibold text-foreground text-elderly-base">{med.name}</div>
                      <div className="text-muted-foreground text-sm">{med.dosage} · {med.times.join(', ')}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    {allTaken ? (
                      <CheckCircle2 className="w-6 h-6 text-health-green ml-auto" />
                    ) : (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span className="text-sm">Pending</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <Link
              href="/elderly/medications"
              className="flex items-center justify-center gap-2 p-3 rounded-xl text-primary text-sm font-medium hover:bg-primary/5 transition-all border border-dashed border-primary/30"
            >
              View full medication schedule <ChevronRight className="w-4 h-4" />
            </Link>
          </CardContent>
        </Card>
      </motion.div>

      {/* Health Vitals */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-elderly-xl font-semibold text-foreground">Your Health Today</h2>
          <Link href="/elderly/health" className="text-sm text-primary flex items-center gap-1 hover:text-primary/80 transition-colors">
            Details <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {vitals.map((vital, i) => {
            const Icon = vital.icon;
            const statusColor = vital.status === 'normal' ? 'text-health-green' : vital.status === 'warning' ? 'text-health-amber' : 'text-health-red';
            const statusLabel = vital.status === 'normal' ? 'Normal' : vital.status === 'warning' ? 'Watch' : 'Alert';
            return (
              <motion.div
                key={vital.label}
                initial="hidden" animate="visible" custom={2 + i * 0.3} variants={fadeUp}
                className="card-surface p-4"
              >
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center mb-3', vital.bg)}>
                  <Icon className={cn('w-4 h-4', vital.color)} />
                </div>
                <div className="text-2xl font-bold text-foreground tabular-nums">
                  {vital.value}
                  <span className="text-base font-normal text-muted-foreground ml-1">{vital.unit}</span>
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">{vital.label}</div>
                <div className={cn('text-xs font-medium mt-1.5', statusColor)}>{statusLabel}</div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Quick Actions Row */}
      <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp}>
        <div className="grid grid-cols-3 gap-3">
          <Link
            href="/elderly/voice"
            className="card-surface p-5 flex flex-col items-center gap-3 text-center hover:shadow-card-hover hover:border-primary/30 transition-all cursor-pointer"
          >
            <div className="w-12 h-12 bg-health-purple-light rounded-2xl flex items-center justify-center">
              <Mic className="w-6 h-6 text-health-purple" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm">Voice Assistant</div>
              <div className="text-xs text-muted-foreground mt-0.5">Talk to your AI</div>
            </div>
          </Link>

          <a
            href="tel:+15552345678"
            className="card-surface p-5 flex flex-col items-center gap-3 text-center hover:shadow-card-hover hover:border-health-green/30 transition-all cursor-pointer"
          >
            <div className="w-12 h-12 bg-health-green-light rounded-2xl flex items-center justify-center">
              <Phone className="w-6 h-6 text-health-green" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm">Call Caregiver</div>
              <div className="text-xs text-muted-foreground mt-0.5">Sarah Johnson</div>
            </div>
          </a>

          <Link
            href="/elderly/health"
            className="card-surface p-5 flex flex-col items-center gap-3 text-center hover:shadow-card-hover hover:border-health-blue/30 transition-all cursor-pointer"
          >
            <div className="w-12 h-12 bg-health-blue-light rounded-2xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-health-blue" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm">Health History</div>
              <div className="text-xs text-muted-foreground mt-0.5">View trends</div>
            </div>
          </Link>
        </div>
      </motion.div>

      {/* Emergency SOS */}
      <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
        <Card className="overflow-hidden gradient-emergency border-health-red/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="w-5 h-5 text-health-red" />
                  <span className="font-semibold text-foreground text-elderly-base">Emergency SOS</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Press if you need immediate help. Your caregiver will be notified right away.
                </p>
              </div>
              <motion.button
                onClick={handleSOS}
                whileTap={{ scale: 0.94 }}
                className={cn(
                  'relative flex-shrink-0 w-20 h-20 rounded-full font-bold text-white text-sm flex flex-col items-center justify-center gap-0.5 transition-all shadow-emergency',
                  sosPressed
                    ? 'bg-health-red/70'
                    : 'bg-health-red hover:bg-health-red/90'
                )}
              >
                {!sosPressed && (
                  <span className="absolute inset-0 rounded-full bg-health-red animate-ping opacity-30" />
                )}
                <AlertTriangle className="w-6 h-6" />
                <span className="text-xs font-bold">SOS</span>
              </motion.button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Daily wellness tip */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-xl">💡</span>
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm mb-0.5">Daily Wellness Tip</div>
              <p className="text-sm text-muted-foreground">
                You've been sitting for a while. A gentle 10-minute walk can improve circulation and mood.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
