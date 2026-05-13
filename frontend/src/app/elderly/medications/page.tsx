'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, isToday } from 'date-fns';
import {
  Pill, CheckCircle2, Clock, AlertCircle, ChevronDown,
  Calendar, TrendingUp, Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockPatients, mockWeeklyData } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function MedicationsPage() {
  const patient = mockPatients[0];
  const [acknowledged, setAcknowledged] = useState<Record<string, boolean>>({});

  const takenCount = patient.medications.reduce((acc, m) => acc + m.taken.filter(Boolean).length, 0);
  const totalCount = patient.medications.reduce((acc, m) => acc + m.taken.length, 0);
  const adherence = Math.round((takenCount / totalCount) * 100);

  function handleTake(medName: string) {
    setAcknowledged((prev) => ({ ...prev, [medName]: true }));
    toast.success(`${medName} marked as taken!`, {
      description: 'Your caregiver has been notified.',
    });
  }

  const timeGroups = [
    { time: 'Morning', hour: 8, icon: '🌅' },
    { time: 'Afternoon', hour: 14, icon: '☀️' },
    { time: 'Evening', hour: 20, icon: '🌙' },
  ];

  return (
    <div className="elderly-view p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <h1 className="text-elderly-3xl font-bold text-foreground mb-1">Medications</h1>
        <p className="text-muted-foreground text-elderly-base">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </motion.div>

      {/* Adherence overview */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-4xl font-bold text-foreground">{adherence}%</div>
                <div className="text-muted-foreground text-sm mt-0.5">Today's adherence</div>
              </div>
              <div className="text-right">
                <Badge variant={adherence >= 85 ? 'success' : 'warning'} className="text-base px-4 py-2">
                  {takenCount} of {totalCount} taken
                </Badge>
              </div>
            </div>
            <Progress
              value={adherence}
              color={adherence >= 85 ? 'bg-health-green' : adherence >= 65 ? 'bg-health-amber' : 'bg-health-red'}
              className="h-3"
            />
            {adherence < 100 && (
              <p className="text-sm text-muted-foreground mt-3 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-health-amber" />
                {totalCount - takenCount} medication{totalCount - takenCount !== 1 ? 's' : ''} still pending today
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Today's schedule by time */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <h2 className="text-elderly-xl font-semibold text-foreground mb-4">Today's Schedule</h2>
        <div className="space-y-4">
          {patient.medications.map((med, idx) => {
            const isTaken = med.taken[0] || acknowledged[med.name];
            return (
              <motion.div
                key={med.name}
                initial="hidden" animate="visible" custom={2 + idx * 0.2} variants={fadeUp}
              >
                <Card className={cn('transition-all', isTaken ? 'border-health-green/30' : 'hover:shadow-card-hover')}>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        'w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0',
                        isTaken ? 'bg-health-green-light' : 'bg-secondary'
                      )}>
                        💊
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-foreground text-elderly-lg">{med.name}</span>
                          {isTaken && <CheckCircle2 className="w-5 h-5 text-health-green flex-shrink-0" />}
                        </div>
                        <div className="text-muted-foreground text-sm">{med.dosage} · {med.frequency}</div>
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {med.times.map((t) => (
                            <span key={t} className="inline-flex items-center gap-1 text-xs bg-secondary px-2.5 py-1 rounded-full text-foreground">
                              <Clock className="w-3 h-3 text-muted-foreground" />
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      {!isTaken ? (
                        <button
                          onClick={() => handleTake(med.name)}
                          className="flex-shrink-0 bg-primary text-white px-5 py-3 rounded-xl font-medium text-base hover:bg-primary/90 active:scale-95 transition-all min-w-[80px]"
                        >
                          Taken
                        </button>
                      ) : (
                        <div className="flex-shrink-0 bg-health-green-light text-health-green px-4 py-3 rounded-xl text-sm font-medium">
                          Done ✓
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Weekly trend */}
      <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle className="text-elderly-lg">This Week's Adherence</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={mockWeeklyData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <defs>
                  <linearGradient id="adherenceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB', fontSize: '13px' }}
                  formatter={(v: number) => [`${v}%`, 'Adherence']}
                />
                <Area
                  type="monotone" dataKey="adherence"
                  stroke="#059669" strokeWidth={2.5}
                  fill="url(#adherenceGrad)"
                  dot={{ r: 4, fill: '#059669', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Important note */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-5">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-foreground mb-1">Medication Reminder</div>
                <p className="text-sm text-muted-foreground">
                  Never skip a dose without speaking to your doctor first. If you experience side effects,
                  contact your caregiver or call 911 in an emergency.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
