'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  Smile, Sun, Cloud, CloudRain, Zap,
  Droplets, Footprints, Moon, Heart,
  TrendingUp, CheckCircle2, Lightbulb,
  Wind, Activity
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { mockWeeklyData } from '@/lib/mock-data';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

const moods = [
  { value: 5, icon: '😄', label: 'Great',   color: 'bg-health-green-light  border-health-green  text-health-green'  },
  { value: 4, icon: '🙂', label: 'Good',    color: 'bg-health-blue-light   border-health-blue   text-health-blue'   },
  { value: 3, icon: '😐', label: 'Okay',    color: 'bg-health-amber-light  border-health-amber  text-health-amber'  },
  { value: 2, icon: '😔', label: 'Not great',color:'bg-secondary            border-border         text-muted-foreground'},
  { value: 1, icon: '😢', label: 'Rough',   color: 'bg-health-red-light    border-health-red    text-health-red'    },
];

const wellnessTips = [
  'A short 10-minute walk after meals can help manage blood sugar levels.',
  'Deep breathing for 5 minutes reduces stress and lowers blood pressure.',
  'Drinking a glass of water before meals helps with hydration and digestion.',
  'Gentle stretching in the morning improves flexibility and reduces stiffness.',
  'Spending 10 minutes outdoors daily boosts mood and vitamin D levels.',
];

export default function WellnessPage() {
  const [mood, setMood] = useState<number | null>(null);
  const [moodSaved, setMoodSaved] = useState(false);
  const [waterGlasses, setWaterGlasses] = useState(3);
  const [stepGoal] = useState(3000);
  const [steps] = useState(1840);
  const [sleepHours, setSleepHours] = useState(7.5);
  const tipIndex = new Date().getDate() % wellnessTips.length;

  function saveMood(v: number) {
    setMood(v);
    setMoodSaved(true);
    const label = moods.find(m => m.value === v)?.label;
    toast.success(`Mood logged: ${label}. Your caregiver has been updated.`);
  }

  const wellnessScore = Math.round(
    ((waterGlasses / 8) * 25) +
    ((steps / stepGoal) * 25) +
    ((sleepHours >= 7 ? 1 : sleepHours / 7) * 25) +
    ((mood ?? 3) / 5 * 25)
  );

  const weeklyMoodData = [
    { day: 'Mon', mood: 4, sleep: 7.5 },
    { day: 'Tue', mood: 3, sleep: 6.5 },
    { day: 'Wed', mood: 5, sleep: 8 },
    { day: 'Thu', mood: 4, sleep: 7 },
    { day: 'Fri', mood: 3, sleep: 6 },
    { day: 'Sat', mood: 4, sleep: 8.5 },
    { day: 'Sun', mood: mood ?? 4, sleep: sleepHours },
  ];

  return (
    <div className="elderly-view p-6 md:p-8 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <h1 className="text-elderly-3xl font-bold text-foreground mb-1">Daily Wellness</h1>
        <p className="text-muted-foreground text-elderly-base">{format(new Date(), 'EEEE, MMMM d')}</p>
      </motion.div>

      {/* Wellness score ring */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24 flex-shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r="40" fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="48" cy="48" r="40" fill="none"
                    stroke={wellnessScore >= 75 ? '#059669' : wellnessScore >= 50 ? '#2563EB' : '#D97706'}
                    strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - wellnessScore / 100)}`}
                    strokeLinecap="round"
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-foreground">{wellnessScore}</span>
                  <span className="text-xs text-muted-foreground">/ 100</span>
                </div>
              </div>
              <div>
                <div className="section-label mb-1">Wellness Score</div>
                <div className="text-2xl font-bold text-foreground mb-1">
                  {wellnessScore >= 80 ? 'Excellent' : wellnessScore >= 60 ? 'Good' : wellnessScore >= 40 ? 'Fair' : 'Needs care'}
                </div>
                <p className="text-sm text-muted-foreground">Based on mood, hydration, activity, and sleep today.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Mood check-in */}
      <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-elderly-lg flex items-center gap-2">
                <Smile className="w-5 h-5 text-health-amber" /> How are you feeling?
              </CardTitle>
              {moodSaved && <Badge variant="success">Logged ✓</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 gap-2">
              {moods.map(m => (
                <button
                  key={m.value}
                  onClick={() => saveMood(m.value)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all active:scale-95',
                    mood === m.value
                      ? m.color
                      : 'border-border bg-card hover:bg-secondary'
                  )}
                >
                  <span className="text-3xl">{m.icon}</span>
                  <span className="text-xs font-medium text-foreground leading-tight text-center">{m.label}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Hydration tracker */}
      <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-elderly-lg flex items-center gap-2">
              <Droplets className="w-5 h-5 text-health-blue" /> Water Intake
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between mb-4">
              <div>
                <span className="text-4xl font-bold text-foreground">{waterGlasses}</span>
                <span className="text-xl text-muted-foreground ml-1">/ 8 glasses</span>
              </div>
              <Badge variant={waterGlasses >= 8 ? 'success' : waterGlasses >= 5 ? 'default' : 'warning'}>
                {waterGlasses >= 8 ? 'Goal reached!' : `${8 - waterGlasses} more to go`}
              </Badge>
            </div>
            <Progress
              value={(waterGlasses / 8) * 100}
              color={waterGlasses >= 8 ? 'bg-health-green' : waterGlasses >= 5 ? 'bg-health-blue' : 'bg-health-amber'}
              className="h-3 mb-5"
            />
            {/* Glass buttons */}
            <div className="flex gap-2 flex-wrap mb-4">
              {Array.from({ length: 8 }, (_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    const next = i < waterGlasses ? i : i + 1;
                    setWaterGlasses(Math.max(0, i === waterGlasses - 1 && waterGlasses > 0 ? waterGlasses - 1 : Math.min(8, i + 1)));
                  }}
                  className={cn(
                    'w-10 h-12 rounded-xl flex items-center justify-center text-xl transition-all active:scale-90',
                    i < waterGlasses ? 'bg-health-blue-light text-health-blue' : 'bg-secondary text-muted-foreground'
                  )}
                >
                  💧
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { if (waterGlasses < 8) { setWaterGlasses(w => w + 1); toast.success('Great job staying hydrated!'); } }}
                className="flex-1 bg-health-blue-light text-health-blue font-medium py-3 rounded-xl hover:bg-health-blue/20 transition-all active:scale-95"
              >
                + Add a glass
              </button>
              <button
                onClick={() => setWaterGlasses(w => Math.max(0, w - 1))}
                className="px-5 py-3 rounded-xl border border-border text-muted-foreground hover:bg-secondary transition-all"
              >
                Undo
              </button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Activity & steps */}
      <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-elderly-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-health-green" /> Activity Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-secondary rounded-2xl p-4">
                <div className="text-xs text-muted-foreground mb-1">Steps taken</div>
                <div className="text-3xl font-bold text-foreground tabular-nums">{steps.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground mt-0.5">Goal: {stepGoal.toLocaleString()}</div>
                <Progress value={(steps / stepGoal) * 100} color="bg-health-green" className="h-1.5 mt-2" />
              </div>
              <div className="bg-secondary rounded-2xl p-4">
                <div className="text-xs text-muted-foreground mb-1">Active minutes</div>
                <div className="text-3xl font-bold text-foreground tabular-nums">28</div>
                <div className="text-xs text-muted-foreground mt-0.5">Goal: 30 min</div>
                <Progress value={93} color="bg-health-amber" className="h-1.5 mt-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Sleep tracker */}
      <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-elderly-lg flex items-center gap-2">
              <Moon className="w-5 h-5 text-health-purple" /> Last Night's Sleep
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-4xl font-bold text-foreground">{sleepHours}</span>
                <span className="text-xl text-muted-foreground ml-1">hours</span>
              </div>
              <Badge variant={sleepHours >= 7 ? 'success' : sleepHours >= 6 ? 'warning' : 'critical'}>
                {sleepHours >= 7 ? 'Good sleep' : sleepHours >= 6 ? 'Fairly rested' : 'Needs more rest'}
              </Badge>
            </div>
            <div className="flex gap-3">
              {[5, 6, 6.5, 7, 7.5, 8, 8.5, 9].map(h => (
                <button
                  key={h}
                  onClick={() => setSleepHours(h)}
                  className={cn(
                    'flex-1 py-2 rounded-xl text-xs font-medium transition-all',
                    sleepHours === h
                      ? 'bg-health-purple-light text-health-purple border border-health-purple/30'
                      : 'bg-secondary text-muted-foreground hover:text-foreground'
                  )}
                >
                  {h}h
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Weekly trends */}
      <motion.div initial="hidden" animate="visible" custom={6} variants={fadeUp}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <CardTitle className="text-elderly-lg">This Week's Wellness</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={weeklyMoodData} margin={{ top: 5, right: 5, bottom: 0, left: -25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 13, fill: '#6B7280' }} axisLine={false} tickLine={false} domain={[0, 5]} />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '13px' }}
                  formatter={(v: number, name: string) => [name === 'mood' ? `${v}/5` : `${v}h`, name === 'mood' ? 'Mood' : 'Sleep']}
                />
                <Line type="monotone" dataKey="mood"  name="mood"  stroke="#D97706" strokeWidth={2.5} dot={{ r: 4, fill: '#D97706', strokeWidth: 0 }} />
                <Line type="monotone" dataKey="sleep" name="sleep" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 4, fill: '#7C3AED', strokeWidth: 0 }} strokeDasharray="4 3" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Daily tip */}
      <motion.div initial="hidden" animate="visible" custom={7} variants={fadeUp}>
        <Card className="gradient-health border-primary/10">
          <CardContent className="p-5 flex gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Lightbulb className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="font-semibold text-foreground text-sm mb-1">Today's Wellness Tip</div>
              <p className="text-sm text-muted-foreground leading-relaxed">{wellnessTips[tipIndex]}</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
