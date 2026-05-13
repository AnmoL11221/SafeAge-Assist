'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Users, Search, Filter, Plus, Heart, Droplets,
  Wind, Activity, MapPin, Clock, Phone, ChevronRight,
  AlertTriangle, CheckCircle2, Pill
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockPatients } from '@/lib/mock-data';
import { formatRelativeTime, cn } from '@/lib/utils';
import type { Patient } from '@/lib/types';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

const statusConfig = {
  stable:    { label: 'Stable',           color: 'bg-health-green',  badge: 'stable' as const,    ring: 'ring-health-green/20'  },
  attention: { label: 'Needs Attention',  color: 'bg-health-amber',  badge: 'attention' as const, ring: 'ring-health-amber/20'  },
  critical:  { label: 'Critical',         color: 'bg-health-red',    badge: 'critical' as const,  ring: 'ring-health-red/20'    },
};

function VitalChip({ icon: Icon, value, unit, warn }: { icon: React.ElementType; value: string | number; unit: string; warn?: boolean }) {
  return (
    <div className={cn('flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium',
      warn ? 'bg-health-amber-light text-health-amber' : 'bg-secondary text-foreground'
    )}>
      <Icon className="w-3 h-3 flex-shrink-0" />
      <span className="tabular-nums">{value}</span>
      <span className="text-muted-foreground font-normal">{unit}</span>
    </div>
  );
}

function PatientCard({ patient, index }: { patient: Patient; index: number }) {
  const sc = statusConfig[patient.status];
  const h = patient.latestHealth;
  const s = patient.latestSafety;

  return (
    <motion.div initial="hidden" animate="visible" custom={index * 0.1} variants={fadeUp}>
      <Link href={`/caregiver/patients/${patient.id}`}>
        <Card className={cn(
          'hover:shadow-card-hover hover:-translate-y-0.5 transition-all cursor-pointer ring-1',
          sc.ring,
          patient.status === 'critical' && 'border-health-red/40'
        )}>
          <CardContent className="p-5">
            {/* Header row */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="relative flex-shrink-0">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-base">
                    {patient.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <span className={cn('absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-card', sc.color)} />
                </div>
                <div>
                  <div className="font-semibold text-foreground">{patient.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Age {patient.age} · Device {patient.deviceId}
                  </div>
                </div>
              </div>
              <Badge variant={sc.badge}>{sc.label}</Badge>
            </div>

            {/* Conditions */}
            {patient.conditions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {patient.conditions.map(c => (
                  <span key={c} className="text-xs bg-secondary text-muted-foreground px-2 py-0.5 rounded-full">{c}</span>
                ))}
              </div>
            )}

            {/* Vitals */}
            {h && (
              <div className="flex flex-wrap gap-2 mb-4">
                <VitalChip icon={Heart} value={h.heartRate} unit="bpm" warn={h.heartRateAboveThreshold} />
                <VitalChip icon={Wind} value={h.oxygenSaturation} unit="%" warn={h.spo2BelowThreshold} />
                <VitalChip icon={Droplets} value={h.glucoseLevel} unit="mg/dL" warn={h.glucoseAboveThreshold} />
                <VitalChip icon={Activity} value={h.bloodPressure.replace(' mmHg','')} unit="mmHg" warn={h.bloodPressureAboveThreshold} />
              </div>
            )}

            {/* Medication adherence */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Pill className="w-3 h-3" />
                  Medication adherence
                </div>
                <span className={cn('text-xs font-semibold',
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
                className="h-1.5"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-3 border-t border-border">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 flex-shrink-0" />
                <span>{s?.location || patient.location || 'Unknown'}</span>
                {s?.movementActivity && (
                  <span className="text-foreground/60">· {s.movementActivity}</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatRelativeTime(patient.lastSeen)}
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}

export default function PatientsPage() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'stable' | 'attention' | 'critical'>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const filtered = mockPatients.filter(p => {
    const matchesQuery = p.name.toLowerCase().includes(query.toLowerCase())
      || p.deviceId.toLowerCase().includes(query.toLowerCase())
      || p.conditions.some(c => c.toLowerCase().includes(query.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const counts = {
    all: mockPatients.length,
    stable: mockPatients.filter(p => p.status === 'stable').length,
    attention: mockPatients.filter(p => p.status === 'attention').length,
    critical: mockPatients.filter(p => p.status === 'critical').length,
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Patients</h1>
            <p className="text-muted-foreground text-sm">{mockPatients.length} patients under your care</p>
          </div>
        </div>
        <button className="flex items-center gap-2 bg-primary text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-primary/90 transition-all">
          <Plus className="w-4 h-4" />
          Add Patient
        </button>
      </motion.div>

      {/* Search & filters */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by name, device ID or condition…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'stable', 'attention', 'critical'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
                statusFilter === s
                  ? 'bg-primary text-white'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              )}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              <span className={cn(
                'ml-1.5 text-xs px-1.5 py-0.5 rounded-full',
                statusFilter === s ? 'bg-white/20' : 'bg-secondary'
              )}>
                {counts[s]}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Patient grid */}
      {filtered.length === 0 ? (
        <motion.div initial="hidden" animate="visible" variants={fadeUp} className="text-center py-20 text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No patients match your search</p>
        </motion.div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-2 gap-5">
          {filtered.map((p, i) => (
            <PatientCard key={p.id} patient={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
