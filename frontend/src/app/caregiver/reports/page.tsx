'use client';

import { motion } from 'framer-motion';
import { FileText, TrendingUp, TrendingDown, Minus, Heart, Droplets, Wind, Activity, Lightbulb, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockWeeklyReport, mockWeeklyData, mockPatients } from '@/lib/mock-data';
import { getMedicationAdherenceColor, cn } from '@/lib/utils';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function ReportsPage() {
  const report = mockWeeklyReport;

  const metrics = [
    {
      icon: Heart,
      label: 'Avg Heart Rate',
      value: `${report.averageHeartRate} bpm`,
      trend: -2,
      status: 'normal',
      color: 'text-health-red',
      bg: 'bg-health-red-light',
    },
    {
      icon: Droplets,
      label: 'Avg Glucose',
      value: `${report.averageGlucose} mg/dL`,
      trend: 4,
      status: 'warning',
      color: 'text-health-amber',
      bg: 'bg-health-amber-light',
    },
    {
      icon: Wind,
      label: 'Avg SpO₂',
      value: `${report.averageSpo2}%`,
      trend: 0,
      status: 'normal',
      color: 'text-health-green',
      bg: 'bg-health-green-light',
    },
    {
      icon: Activity,
      label: 'Health Alerts',
      value: `${report.healthAlerts} alerts`,
      trend: -1,
      status: report.healthAlerts > 5 ? 'warning' : 'normal',
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Weekly Reports</h1>
              <p className="text-muted-foreground text-sm">
                Jan 6 – Jan 12, 2025 · Aggregated across all patients
              </p>
            </div>
          </div>
          <button className="flex items-center gap-2 text-sm text-primary border border-primary/30 px-4 py-2 rounded-xl hover:bg-primary/5 transition-all">
            <Download className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </motion.div>

      {/* Risk level */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card className={cn(
          'border-2',
          report.riskLevel === 'low' ? 'border-health-green/30 bg-health-green-light/30' :
          report.riskLevel === 'medium' ? 'border-health-amber/30 bg-health-amber-light/30' :
          'border-health-red/30 bg-health-red-light/30'
        )}>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="section-label mb-1">Overall Risk Assessment</div>
              <div className="text-2xl font-bold text-foreground capitalize">{report.riskLevel} Risk</div>
              <p className="text-sm text-muted-foreground mt-1">{report.activitySummary}</p>
            </div>
            <Badge variant={report.riskLevel === 'low' ? 'success' : report.riskLevel === 'medium' ? 'warning' : 'critical'} className="text-base px-4 py-2">
              {report.riskLevel === 'low' ? '✓ Good' : report.riskLevel === 'medium' ? '⚠ Watch' : '! Alert'}
            </Badge>
          </CardContent>
        </Card>
      </motion.div>

      {/* Metrics grid */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {metrics.map((m) => {
            const Icon = m.icon;
            const TrendIcon = m.trend > 0 ? TrendingUp : m.trend < 0 ? TrendingDown : Minus;
            return (
              <Card key={m.label}>
                <CardContent className="p-5">
                  <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center mb-3', m.bg)}>
                    <Icon className={cn('w-4 h-4', m.color)} />
                  </div>
                  <div className="text-xl font-bold text-foreground">{m.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{m.label}</div>
                  <div className={cn(
                    'flex items-center gap-1 text-xs mt-2 font-medium',
                    m.trend === 0 ? 'text-muted-foreground' : m.status === 'normal' ? 'text-health-green' : 'text-health-amber'
                  )}>
                    <TrendIcon className="w-3 h-3" />
                    {m.trend === 0 ? 'No change' : `${Math.abs(m.trend)} from last week`}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </motion.div>

      {/* Charts row */}
      <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp} className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Medication Adherence Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={mockWeeklyData} margin={{ top: 5, right: 5, bottom: 5, left: -25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                  formatter={(v: number) => [`${v}%`, 'Adherence']}
                />
                <Line type="monotone" dataKey="adherence" stroke="#059669" strokeWidth={2.5} dot={{ r: 4, fill: '#059669', strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Health Score vs Adherence</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={mockWeeklyData} margin={{ top: 5, right: 5, bottom: 5, left: -25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '12px' }} />
                <Legend iconType="circle" iconSize={8} />
                <Bar dataKey="adherence" name="Adherence %" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="healthScore" name="Health Score" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Per-patient adherence */}
      <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
        <Card>
          <CardHeader>
            <CardTitle>Patient Medication Adherence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {mockPatients.map((patient) => (
              <div key={patient.id}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center text-xs font-semibold text-foreground">
                      {patient.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <span className="font-medium text-foreground">{patient.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={cn('font-semibold text-sm', getMedicationAdherenceColor(patient.adherenceRate))}>
                      {patient.adherenceRate}%
                    </span>
                    <Badge variant={patient.adherenceRate >= 85 ? 'success' : patient.adherenceRate >= 65 ? 'warning' : 'critical'}>
                      {patient.adherenceRate >= 85 ? 'Good' : patient.adherenceRate >= 65 ? 'Fair' : 'Poor'}
                    </Badge>
                  </div>
                </div>
                <Progress
                  value={patient.adherenceRate}
                  color={patient.adherenceRate >= 85 ? 'bg-health-green' : patient.adherenceRate >= 65 ? 'bg-health-amber' : 'bg-health-red'}
                  className="h-2"
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* AI Insights */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-primary" />
              <CardTitle>AI Health Insights</CardTitle>
              <Badge variant="default" className="text-xs ml-auto">Generated by AI</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {report.aiInsights.map((insight, i) => (
              <div key={i} className="flex gap-3 p-4 bg-card/80 rounded-xl border border-border/50">
                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-primary">
                  {i + 1}
                </div>
                <p className="text-sm text-foreground leading-relaxed">{insight}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
