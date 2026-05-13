'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Users, Bell, TrendingUp, Activity, AlertTriangle,
  CheckCircle2, Clock, ChevronRight, Heart, Pill,
  Shield, Bot, Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  mockPatients, mockAlerts, mockCurrentUser,
  mockAgentStatuses, mockWeeklyData
} from '@/lib/mock-data';
import { formatRelativeTime, cn } from '@/lib/utils';
import Link from 'next/link';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

function PatientStatusCard({ patient }: { patient: typeof mockPatients[0] }) {
  const statusConfig = {
    stable: { color: 'bg-health-green', badge: 'stable' as const, label: 'Stable' },
    attention: { color: 'bg-health-amber', badge: 'attention' as const, label: 'Needs Attention' },
    critical: { color: 'bg-health-red', badge: 'critical' as const, label: 'Critical' },
  };
  const sc = statusConfig[patient.status];

  return (
    <Link href={`/caregiver/patients/${patient.id}`}>
      <Card className="hover:shadow-card-hover hover:-translate-y-0.5 transition-all cursor-pointer">
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-xl flex-shrink-0">
                {patient.name.split(' ').map(n => n[0]).join('')}
              </div>
              <span className={cn('absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-card', sc.color)} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-semibold text-foreground truncate">{patient.name}</span>
                <Badge variant={sc.badge} className="text-xs flex-shrink-0">{sc.label}</Badge>
              </div>
              <div className="text-xs text-muted-foreground mb-3">
                Age {patient.age} · Device {patient.deviceId}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-sm font-semibold text-foreground">{patient.latestHealth?.heartRate ?? '—'}</div>
                  <div className="text-xs text-muted-foreground">bpm</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-semibold text-foreground">{patient.latestHealth?.oxygenSaturation ?? '—'}%</div>
                  <div className="text-xs text-muted-foreground">SpO₂</div>
                </div>
                <div className="text-center">
                  <div className={cn('text-sm font-semibold', patient.adherenceRate >= 85 ? 'text-health-green' : patient.adherenceRate >= 65 ? 'text-health-amber' : 'text-health-red')}>
                    {patient.adherenceRate}%
                  </div>
                  <div className="text-xs text-muted-foreground">Adherence</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>{patient.latestSafety?.movementActivity || 'Unknown'} · {patient.location}</span>
                <span>{formatRelativeTime(patient.lastSeen)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function AlertItem({ alert }: { alert: typeof mockAlerts[0] }) {
  const severityConfig = {
    low: { color: 'text-muted-foreground', bg: 'bg-secondary', icon: '•' },
    medium: { color: 'text-health-amber', bg: 'bg-health-amber-light', icon: '⚠' },
    high: { color: 'text-health-red', bg: 'bg-health-red-light', icon: '!' },
    critical: { color: 'text-health-red', bg: 'bg-health-red-light', icon: '🚨' },
  };
  const sc = severityConfig[alert.severity];

  return (
    <div className={cn(
      'flex gap-3 p-4 rounded-xl transition-all',
      alert.acknowledged ? 'opacity-60' : '',
      alert.severity === 'critical' ? 'bg-health-red-light border border-health-red/20' : 'bg-card border border-border'
    )}>
      <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0', sc.bg, sc.color)}>
        {sc.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="font-medium text-foreground text-sm">{alert.patientName}</span>
          {alert.acknowledged && <CheckCircle2 className="w-4 h-4 text-health-green flex-shrink-0" />}
        </div>
        <p className="text-sm text-muted-foreground leading-snug">{alert.message}</p>
        <div className="text-xs text-muted-foreground mt-1.5">{formatRelativeTime(alert.timestamp)}</div>
      </div>
    </div>
  );
}

export default function CaregiverDashboard() {
  const activeAlerts = mockAlerts.filter((a) => !a.acknowledged);
  const criticalPatients = mockPatients.filter((p) => p.status === 'critical').length;
  const avgAdherence = Math.round(mockPatients.reduce((a, p) => a + p.adherenceRate, 0) / mockPatients.length);
  const stablePatients = mockPatients.filter((p) => p.status === 'stable').length;

  const summaryStats = [
    { label: 'Total Patients', value: mockPatients.length, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Active Alerts', value: activeAlerts.length, icon: Bell, color: 'text-health-red', bg: 'bg-health-red-light' },
    { label: 'Avg Adherence', value: `${avgAdherence}%`, icon: Pill, color: 'text-health-green', bg: 'bg-health-green-light' },
    { label: 'Stable Today', value: `${stablePatients}/${mockPatients.length}`, icon: Shield, color: 'text-health-blue', bg: 'bg-health-blue-light' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Good morning, {mockCurrentUser.name.split(' ')[0]}</h1>
            <p className="text-muted-foreground mt-0.5">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
          </div>
          {criticalPatients > 0 && (
            <motion.div
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex items-center gap-2 bg-health-red-light text-health-red px-4 py-2.5 rounded-xl border border-health-red/20"
            >
              <AlertTriangle className="w-4 h-4" />
              <span className="font-semibold text-sm">{criticalPatients} critical patient{criticalPatients > 1 ? 's' : ''}</span>
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* Summary stats */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {summaryStats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="p-5">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', stat.bg)}>
                    <Icon className={cn('w-5 h-5', stat.color)} />
                  </div>
                  <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-sm text-muted-foreground mt-0.5">{stat.label}</div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Patients grid */}
        <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp} className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Patients</h2>
            <Link href="/caregiver/patients" className="text-sm text-primary flex items-center gap-1 hover:text-primary/80 transition-colors">
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {mockPatients.map((p) => (
              <PatientStatusCard key={p.id} patient={p} />
            ))}
          </div>
        </motion.div>

        {/* Alerts feed */}
        <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Recent Alerts</h2>
            <Link href="/caregiver/alerts" className="text-sm text-primary flex items-center gap-1 hover:text-primary/80 transition-colors">
              All alerts <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {mockAlerts.slice(0, 4).map((alert) => (
              <AlertItem key={alert.id} alert={alert} />
            ))}
          </div>
        </motion.div>
      </div>

      {/* AI Agent Status */}
      <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-primary" />
                <CardTitle>AI Agents Status</CardTitle>
              </div>
              <Badge variant="success" className="gap-1">
                <span className="w-1.5 h-1.5 bg-health-green rounded-full animate-pulse" />
                All systems active
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {mockAgentStatuses.map((agent) => {
                const statusMap = {
                  active: { color: 'text-health-green', bg: 'bg-health-green-light', dot: 'bg-health-green', label: 'Active' },
                  processing: { color: 'text-health-blue', bg: 'bg-health-blue-light', dot: 'bg-health-blue', label: 'Processing' },
                  idle: { color: 'text-muted-foreground', bg: 'bg-secondary', dot: 'bg-muted-foreground', label: 'Idle' },
                  error: { color: 'text-health-red', bg: 'bg-health-red-light', dot: 'bg-health-red', label: 'Error' },
                };
                const sc = statusMap[agent.status];
                return (
                  <div key={agent.name} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50">
                    <div className={cn('w-2 h-2 rounded-full flex-shrink-0', sc.dot, agent.status === 'processing' ? 'animate-pulse' : '')} />
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-foreground truncate">{agent.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {agent.currentTask ? agent.currentTask : `${agent.tasksCompleted} tasks`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly adherence chart */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>Weekly Medication Adherence (All Patients)</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={mockWeeklyData} margin={{ top: 5, right: 10, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB', fontSize: '13px' }}
                  formatter={(v: number) => [`${v}%`, 'Adherence']}
                />
                <Bar dataKey="adherence" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
