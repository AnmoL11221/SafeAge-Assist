'use client';

import { motion } from 'framer-motion';
import { Heart, Droplets, Wind, Activity, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mockPatients, mockHealthHistory } from '@/lib/mock-data';
import { getHealthStatus, cn } from '@/lib/utils';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

function StatusBadge({ status }: { status: 'normal' | 'warning' | 'critical' }) {
  const map = {
    normal: { variant: 'success' as const, label: 'Normal' },
    warning: { variant: 'warning' as const, label: 'Watch' },
    critical: { variant: 'critical' as const, label: 'Alert' },
  };
  return <Badge variant={map[status].variant}>{map[status].label}</Badge>;
}

export default function HealthPage() {
  const patient = mockPatients[0];
  const h = patient.latestHealth!;

  const metrics = [
    {
      icon: Heart,
      label: 'Heart Rate',
      value: h.heartRate,
      unit: 'bpm',
      status: getHealthStatus(h.heartRate, 'heartRate'),
      color: '#DC2626',
      bgColor: 'bg-health-red-light',
      iconColor: 'text-health-red',
      normal: '60–100 bpm',
      trend: -3,
      dataKey: 'heartRate',
    },
    {
      icon: Droplets,
      label: 'Glucose Level',
      value: h.glucoseLevel,
      unit: 'mg/dL',
      status: getHealthStatus(h.glucoseLevel, 'glucose'),
      color: '#D97706',
      bgColor: 'bg-health-amber-light',
      iconColor: 'text-health-amber',
      normal: '70–130 mg/dL',
      trend: 5,
      dataKey: 'glucose',
    },
    {
      icon: Wind,
      label: 'Oxygen (SpO₂)',
      value: h.oxygenSaturation,
      unit: '%',
      status: getHealthStatus(h.oxygenSaturation, 'spo2'),
      color: '#059669',
      bgColor: 'bg-health-green-light',
      iconColor: 'text-health-green',
      normal: '≥ 95%',
      trend: 0,
      dataKey: 'spo2',
    },
  ];

  return (
    <div className="elderly-view p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <h1 className="text-elderly-3xl font-bold text-foreground mb-1">My Health</h1>
        <p className="text-muted-foreground text-elderly-base">Last updated just now • All readings auto-synced</p>
      </motion.div>

      {/* Overall health score */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="section-label mb-2">Overall Health Score</div>
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-bold text-foreground">{patient.healthScore}</span>
                  <span className="text-xl text-muted-foreground mb-1">/100</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Your health is in good shape today.
                </p>
              </div>
              <div className="w-20 h-20 rounded-full border-4 border-health-green flex items-center justify-center">
                <span className="text-2xl font-bold text-health-green">{patient.healthScore}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Vitals cards */}
      {metrics.map((m, i) => {
        const Icon = m.icon;
        const TrendIcon = m.trend > 0 ? TrendingUp : m.trend < 0 ? TrendingDown : Minus;
        const trendColor = m.trend === 0 ? 'text-muted-foreground' :
          m.status === 'normal' ? 'text-health-green' : 'text-health-amber';

        return (
          <motion.div key={m.label} initial="hidden" animate="visible" custom={2 + i * 0.3} variants={fadeUp}>
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', m.bgColor)}>
                      <Icon className={cn('w-5 h-5', m.iconColor)} />
                    </div>
                    <div>
                      <CardTitle className="text-elderly-base">{m.label}</CardTitle>
                      <p className="text-xs text-muted-foreground">Normal: {m.normal}</p>
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <span className="text-4xl font-bold text-foreground tabular-nums">{m.value}</span>
                    <span className="text-base text-muted-foreground ml-1">{m.unit}</span>
                  </div>
                  <div className={cn('flex items-center gap-1 text-sm', trendColor)}>
                    <TrendIcon className="w-4 h-4" />
                    <span>{m.trend === 0 ? 'Stable' : `${Math.abs(m.trend)} from yesterday`}</span>
                  </div>
                </div>

                <ResponsiveContainer width="100%" height={100}>
                  <AreaChart data={mockHealthHistory} margin={{ top: 5, right: 5, bottom: 0, left: -30 }}>
                    <defs>
                      <linearGradient id={`grad-${m.dataKey}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={m.color} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={m.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval={5} />
                    <YAxis hide />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                      labelFormatter={(v) => `${v} today`}
                    />
                    <Area
                      type="monotone"
                      dataKey={m.dataKey}
                      stroke={m.color}
                      strokeWidth={2}
                      fill={`url(#grad-${m.dataKey})`}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}

      {/* Blood Pressure */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-health-blue-light flex items-center justify-center">
                  <Activity className="w-5 h-5 text-health-blue" />
                </div>
                <div>
                  <CardTitle className="text-elderly-base">Blood Pressure</CardTitle>
                  <p className="text-xs text-muted-foreground">Normal: 90/60 – 130/80 mmHg</p>
                </div>
              </div>
              <StatusBadge status={h.bloodPressureAboveThreshold ? 'warning' : 'normal'} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-foreground tabular-nums mb-1">
              {h.bloodPressure.replace(' mmHg', '')}
            </div>
            <div className="text-base text-muted-foreground">mmHg</div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-secondary rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Systolic</div>
                <div className="text-xl font-semibold text-foreground">
                  {h.bloodPressure.split('/')[0]}
                </div>
              </div>
              <div className="bg-secondary rounded-xl p-3">
                <div className="text-xs text-muted-foreground mb-0.5">Diastolic</div>
                <div className="text-xl font-semibold text-foreground">
                  {h.bloodPressure.split('/')[1]?.replace(' mmHg', '')}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
