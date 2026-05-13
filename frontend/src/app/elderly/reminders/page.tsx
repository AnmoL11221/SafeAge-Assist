'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Calendar, CheckCircle2, Clock, Pill, Dumbbell,
  Droplets, Stethoscope, ChevronRight, Bell, Info,
  RotateCcw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

type ReminderType = 'medication' | 'exercise' | 'hydration' | 'appointment';

interface Reminder {
  id: string;
  type: ReminderType;
  title: string;
  detail: string;
  scheduledTime: string;
  done: boolean;
  recurring: boolean;
}

const typeConfig: Record<ReminderType, { icon: React.ElementType; color: string; bg: string; accent: string }> = {
  medication:  { icon: Pill,        color: 'text-health-blue',   bg: 'bg-health-blue-light',   accent: 'border-health-blue/20'   },
  exercise:    { icon: Dumbbell,    color: 'text-health-green',  bg: 'bg-health-green-light',  accent: 'border-health-green/20'  },
  hydration:   { icon: Droplets,    color: 'text-health-amber',  bg: 'bg-health-amber-light',  accent: 'border-health-amber/20'  },
  appointment: { icon: Stethoscope, color: 'text-health-purple', bg: 'bg-health-purple-light', accent: 'border-health-purple/20' },
};

const initialReminders: Reminder[] = [
  { id: '1', type: 'medication',  title: 'Morning Medications',        detail: 'Metformin 500mg + Lisinopril 10mg + Aspirin 81mg',  scheduledTime: '08:00', done: true,  recurring: true  },
  { id: '2', type: 'hydration',   title: 'Drink a glass of water',     detail: 'Morning hydration — aim for 8 glasses today',        scheduledTime: '09:00', done: true,  recurring: true  },
  { id: '3', type: 'exercise',    title: 'Morning walk',               detail: '10–15 minutes of light walking outdoors or indoors',  scheduledTime: '10:00', done: false, recurring: true  },
  { id: '4', type: 'hydration',   title: 'Midday water reminder',      detail: 'Stay hydrated — halfway to your daily goal',          scheduledTime: '12:00', done: false, recurring: true  },
  { id: '5', type: 'medication',  title: 'Afternoon check-in',         detail: 'Confirm morning medications were taken',              scheduledTime: '14:00', done: false, recurring: true  },
  { id: '6', type: 'exercise',    title: 'Gentle stretching',          detail: '5 minutes of light stretching to ease stiffness',    scheduledTime: '15:30', done: false, recurring: true  },
  { id: '7', type: 'appointment', title: 'Dr. Reed — Follow-up',       detail: 'Video call with Dr. Michael Reed — blood pressure review', scheduledTime: '16:00', done: false, recurring: false },
  { id: '8', type: 'hydration',   title: 'Afternoon water',            detail: 'Third glass of water for the day',                   scheduledTime: '17:00', done: false, recurring: true  },
  { id: '9', type: 'medication',  title: 'Evening Medications',        detail: 'Metformin 500mg (evening dose)',                      scheduledTime: '20:00', done: false, recurring: true  },
  { id: '10',type: 'hydration',   title: 'Evening water',              detail: 'Final hydration reminder for the day',               scheduledTime: '21:00', done: false, recurring: true  },
];

export default function RemindersPage() {
  const [reminders, setReminders] = useState(initialReminders);
  const [filter, setFilter] = useState<'all' | ReminderType>('all');

  const done = reminders.filter(r => r.done).length;
  const total = reminders.length;
  const pct = Math.round((done / total) * 100);

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  function isPast(time: string) {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m < currentMinutes;
  }

  function markDone(id: string) {
    setReminders(rs => rs.map(r => r.id === id ? { ...r, done: true } : r));
    const rem = reminders.find(r => r.id === id);
    toast.success(`${rem?.title} marked as done!`);
  }

  function unmark(id: string) {
    setReminders(rs => rs.map(r => r.id === id ? { ...r, done: false } : r));
  }

  const filtered = filter === 'all' ? reminders : reminders.filter(r => r.type === filter);

  const groups = [
    { label: 'Morning', range: '06:00–11:59' },
    { label: 'Afternoon', range: '12:00–17:59' },
    { label: 'Evening', range: '18:00–23:59' },
  ];

  function getGroup(time: string) {
    const h = parseInt(time.split(':')[0]);
    if (h < 12) return 'Morning';
    if (h < 18) return 'Afternoon';
    return 'Evening';
  }

  const filterButtons: { key: 'all' | ReminderType; label: string }[] = [
    { key: 'all',         label: 'All'          },
    { key: 'medication',  label: 'Medications'  },
    { key: 'exercise',    label: 'Exercise'     },
    { key: 'hydration',   label: 'Hydration'    },
    { key: 'appointment', label: 'Appointments' },
  ];

  return (
    <div className="elderly-view p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <h1 className="text-elderly-3xl font-bold text-foreground mb-1">Today's Reminders</h1>
        <p className="text-muted-foreground text-elderly-base">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </motion.div>

      {/* Progress summary */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-6">
            <div className="flex items-end justify-between mb-3">
              <div>
                <div className="text-4xl font-bold text-foreground">{pct}%</div>
                <div className="text-sm text-muted-foreground mt-0.5">of today's tasks done</div>
              </div>
              <Badge variant={pct === 100 ? 'success' : pct >= 60 ? 'default' : 'warning'} className="text-sm px-3 py-1.5">
                {done}/{total} completed
              </Badge>
            </div>
            <Progress
              value={pct}
              color={pct === 100 ? 'bg-health-green' : pct >= 60 ? 'bg-primary' : 'bg-health-amber'}
              className="h-3"
            />
            {pct === 100 && (
              <p className="text-sm text-health-green font-medium mt-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Amazing! You've completed everything today.
              </p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Type filter */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filterButtons.map(fb => (
            <button
              key={fb.key}
              onClick={() => setFilter(fb.key)}
              className={cn(
                'flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all',
                filter === fb.key
                  ? 'bg-primary text-white'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              )}
            >
              {fb.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Grouped reminders */}
      {groups.map((group, gi) => {
        const items = filtered.filter(r => getGroup(r.scheduledTime) === group.label);
        if (items.length === 0) return null;

        return (
          <motion.div key={group.label} initial="hidden" animate="visible" custom={3 + gi * 0.5} variants={fadeUp} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="section-label">{group.label}</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {items.map((reminder, ri) => {
              const tc = typeConfig[reminder.type];
              const Icon = tc.icon;
              const overdue = isPast(reminder.scheduledTime) && !reminder.done;

              return (
                <motion.div
                  key={reminder.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: ri * 0.05 }}
                >
                  <Card className={cn(
                    'transition-all',
                    reminder.done && 'opacity-60',
                    overdue && 'border-health-amber/40',
                    reminder.done && 'border-health-green/20 bg-health-green-light/20'
                  )}>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0', tc.bg)}>
                          <Icon className={cn('w-6 h-6', tc.color)} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={cn(
                              'font-semibold text-elderly-base',
                              reminder.done ? 'line-through text-muted-foreground' : 'text-foreground'
                            )}>
                              {reminder.title}
                            </span>
                            {overdue && !reminder.done && (
                              <Badge variant="warning" className="text-xs">Overdue</Badge>
                            )}
                            {reminder.recurring && (
                              <RotateCcw className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5 leading-snug">{reminder.detail}</p>
                          <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            {reminder.scheduledTime}
                            {reminder.type === 'appointment' && (
                              <span className="ml-1 text-health-purple font-medium">· Video call</span>
                            )}
                          </div>
                        </div>

                        {reminder.done ? (
                          <button
                            onClick={() => unmark(reminder.id)}
                            className="flex-shrink-0 w-12 h-12 rounded-2xl bg-health-green-light flex items-center justify-center"
                          >
                            <CheckCircle2 className="w-6 h-6 text-health-green" />
                          </button>
                        ) : (
                          <button
                            onClick={() => markDone(reminder.id)}
                            className="flex-shrink-0 bg-primary text-white px-5 py-3 rounded-2xl font-medium text-base hover:bg-primary/90 active:scale-95 transition-all min-w-[72px]"
                          >
                            Done
                          </button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        );
      })}

      {/* Info tip */}
      <motion.div initial="hidden" animate="visible" custom={7} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-5 flex gap-3">
            <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              Reminders marked as done are shared with your caregiver. Recurring reminders reset automatically each day.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
