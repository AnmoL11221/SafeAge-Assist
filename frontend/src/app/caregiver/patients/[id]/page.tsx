'use client';

import { use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  ChevronLeft, Heart, Droplets, Wind, Activity,
  Pill, MapPin, Phone, Clock, Shield, AlertTriangle,
  CheckCircle2, TrendingUp, TrendingDown, Minus,
  FileText, Bell, Calendar
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockPatients, mockAlerts, mockHealthHistory } from '@/lib/mock-data';
import { formatRelativeTime, getHealthStatus, cn } from '@/lib/utils';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const patient = mockPatients.find(p => p.id === id) ?? mockPatients[0];
  const patientAlerts = mockAlerts.filter(a => a.userId === patient.id);
  const h = patient.latestHealth!;
  const s = patient.latestSafety;

  const statusConfig = {
    stable:    { label: 'Stable',          badge: 'stable' as const,    dot: 'bg-health-green'  },
    attention: { label: 'Needs Attention', badge: 'attention' as const, dot: 'bg-health-amber'  },
    critical:  { label: 'Critical',        badge: 'critical' as const,  dot: 'bg-health-red'    },
  };
  const sc = statusConfig[patient.status];

  const vitals = [
    { icon: Heart,     label: 'Heart Rate',     value: h.heartRate,       unit: 'bpm',   warn: h.heartRateAboveThreshold,     color: '#DC2626', bg: 'bg-health-red-light',    ic: 'text-health-red',    key: 'heartRate'  },
    { icon: Wind,      label: 'SpO₂',           value: h.oxygenSaturation,unit: '%',     warn: h.spo2BelowThreshold,          color: '#059669', bg: 'bg-health-green-light',  ic: 'text-health-green',  key: 'spo2'       },
    { icon: Droplets,  label: 'Glucose',        value: h.glucoseLevel,    unit: 'mg/dL', warn: h.glucoseAboveThreshold,       color: '#D97706', bg: 'bg-health-amber-light',  ic: 'text-health-amber',  key: 'glucose'    },
    { icon: Activity,  label: 'Blood Pressure', value: h.bloodPressure.replace(' mmHg',''), unit: 'mmHg', warn: h.bloodPressureAboveThreshold, color: '#2563EB', bg: 'bg-health-blue-light', ic: 'text-health-blue', key: 'bp' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Back + header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <Link href="/caregiver/patients" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors w-fit">
          <ChevronLeft className="w-4 h-4" /> All Patients
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                {patient.name.split(' ').map(n => n[0]).join('')}
              </div>
              <span className={cn('absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-background', sc.dot)} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{patient.name}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                <span>Age {patient.age}</span>
                <span>·</span>
                <span>Device {patient.deviceId}</span>
                {s?.location && (
                  <>
                    <span>·</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{s.location}</span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={sc.badge} className="text-sm px-3 py-1.5">{sc.label}</Badge>
            <button
              onClick={() => toast.success(`Calling ${patient.name}…`)}
              className="flex items-center gap-2 border border-border text-foreground px-4 py-2 rounded-xl text-sm font-medium hover:bg-secondary transition-all"
            >
              <Phone className="w-4 h-4" /> Contact
            </button>
          </div>
        </div>
      </motion.div>

      {/* Conditions */}
      {patient.conditions.length > 0 && (
        <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp} className="flex flex-wrap gap-2">
          {patient.conditions.map(c => (
            <span key={c} className="text-sm bg-secondary text-foreground px-3 py-1 rounded-full border border-border">{c}</span>
          ))}
        </motion.div>
      )}

      {/* Summary cards */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Health Score', value: patient.healthScore, suffix: '/100', color: patient.healthScore >= 80 ? 'text-health-green' : patient.healthScore >= 60 ? 'text-health-amber' : 'text-health-red' },
            { label: 'Adherence', value: `${patient.adherenceRate}%`, suffix: '', color: patient.adherenceRate >= 85 ? 'text-health-green' : patient.adherenceRate >= 65 ? 'text-health-amber' : 'text-health-red' },
            { label: 'Active Alerts', value: patientAlerts.filter(a => !a.acknowledged).length, suffix: '', color: patientAlerts.some(a => !a.acknowledged && a.severity === 'critical') ? 'text-health-red' : 'text-foreground' },
            { label: 'Last Seen', value: formatRelativeTime(patient.lastSeen), suffix: '', color: 'text-foreground', small: true },
          ].map(stat => (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="text-xs text-muted-foreground mb-1">{stat.label}</div>
                <div className={cn('font-bold', stat.small ? 'text-base' : 'text-2xl', stat.color)}>
                  {stat.value}{stat.suffix}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Vitals */}
        <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp} className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Latest Vitals</h2>
          <div className="grid grid-cols-2 gap-3">
            {vitals.map(v => {
              const Icon = v.icon;
              return (
                <Card key={v.label} className={cn(v.warn && 'border-health-amber/40')}>
                  <CardContent className="p-4">
                    <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center mb-2', v.bg)}>
                      <Icon className={cn('w-4 h-4', v.ic)} />
                    </div>
                    <div className="text-xl font-bold text-foreground tabular-nums">{v.value}</div>
                    <div className="text-xs text-muted-foreground">{v.label} · {v.unit}</div>
                    {v.warn && (
                      <div className="flex items-center gap-1 mt-1.5 text-xs text-health-amber font-medium">
                        <AlertTriangle className="w-3 h-3" /> Above threshold
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Recorded {formatRelativeTime(h.timestamp)}
          </div>
        </motion.div>

        {/* Medications */}
        <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp} className="space-y-4">
          <h2 className="text-xl font-semibold text-foreground">Medications</h2>
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Today's adherence</span>
                <span className={cn('text-sm font-semibold',
                  patient.adherenceRate >= 85 ? 'text-health-green'
                  : patient.adherenceRate >= 65 ? 'text-health-amber'
                  : 'text-health-red'
                )}>
                  {patient.adherenceRate}%
                </span>
              </div>
              <Progress
                value={patient.adherenceRate}
                color={patient.adherenceRate >= 85 ? 'bg-health-green' : patient.adherenceRate >= 65 ? 'bg-health-amber' : 'bg-health-red'}
                className="h-2 mb-3"
              />
              {patient.medications.map(med => {
                const allTaken = med.taken.every(Boolean);
                return (
                  <div key={med.name} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base">💊</span>
                      <div>
                        <div className="text-sm font-medium text-foreground">{med.name}</div>
                        <div className="text-xs text-muted-foreground">{med.dosage} · {med.times.join(', ')}</div>
                      </div>
                    </div>
                    {allTaken
                      ? <CheckCircle2 className="w-5 h-5 text-health-green flex-shrink-0" />
                      : <span className="text-xs text-health-amber font-medium">Pending</span>
                    }
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Health trend chart */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle>24-Hour Health Trend</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={mockHealthHistory} margin={{ top: 5, right: 5, bottom: 0, left: -25 }}>
                <defs>
                  <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DC2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="spo2Grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval={5} />
                <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                <Area type="monotone" dataKey="heartRate" name="Heart Rate" stroke="#DC2626" strokeWidth={2} fill="url(#hrGrad)" dot={false} />
                <Area type="monotone" dataKey="spo2" name="SpO₂" stroke="#059669" strokeWidth={2} fill="url(#spo2Grad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Safety & location */}
      <motion.div initial="hidden" animate="visible" custom={6} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              <CardTitle>Safety & Activity</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { label: 'Current Activity', value: s?.movementActivity || 'Unknown', icon: Activity },
                { label: 'Location', value: s?.location || 'Unknown', icon: MapPin },
                { label: 'Fall Detected', value: s?.fallDetected ? 'Yes — Alert sent' : 'No falls today', icon: Shield, warn: s?.fallDetected },
              ].map(item => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className={cn('rounded-xl p-4 border', item.warn ? 'bg-health-red-light border-health-red/20' : 'bg-secondary border-transparent')}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Icon className={cn('w-4 h-4', item.warn ? 'text-health-red' : 'text-muted-foreground')} />
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                    </div>
                    <div className={cn('font-semibold text-sm', item.warn ? 'text-health-red' : 'text-foreground')}>
                      {item.value}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent alerts */}
      {patientAlerts.length > 0 && (
        <motion.div initial="hidden" animate="visible" custom={7} variants={fadeUp}>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-primary" />
                  <CardTitle>Recent Alerts</CardTitle>
                </div>
                <Link href="/caregiver/alerts" className="text-sm text-primary hover:text-primary/80 transition-colors">
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {patientAlerts.map(alert => (
                <div key={alert.id} className={cn(
                  'flex gap-3 p-3 rounded-xl border',
                  !alert.acknowledged && alert.severity === 'critical' ? 'bg-health-red-light border-health-red/20' : 'bg-secondary border-transparent'
                )}>
                  <div className={cn('w-2 h-2 rounded-full flex-shrink-0 mt-1.5',
                    alert.severity === 'critical' ? 'bg-health-red'
                    : alert.severity === 'high' ? 'bg-health-amber'
                    : 'bg-muted-foreground'
                  )} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={alert.severity === 'critical' ? 'critical' : alert.severity === 'high' ? 'destructive' : 'warning'} className="text-xs">
                        {alert.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{formatRelativeTime(alert.timestamp)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 leading-snug">{alert.message}</p>
                    {alert.acknowledged && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-health-green">
                        <CheckCircle2 className="w-3 h-3" /> Acknowledged
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
