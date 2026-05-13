'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Filter, CheckCircle2, AlertTriangle, Heart, Pill, Shield, Activity } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mockAlerts } from '@/lib/mock-data';
import { formatRelativeTime, cn } from '@/lib/utils';
import type { Alert } from '@/lib/types';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

type FilterType = 'all' | 'unread' | 'critical' | 'medication' | 'health' | 'fall';

const alertTypeIcon = {
  health: Heart,
  fall: Shield,
  medication: Pill,
  emergency: AlertTriangle,
  inactivity: Activity,
};

const alertTypeColor = {
  health: 'text-health-red bg-health-red-light',
  fall: 'text-health-amber bg-health-amber-light',
  medication: 'text-health-blue bg-health-blue-light',
  emergency: 'text-health-red bg-health-red-light',
  inactivity: 'text-health-purple bg-health-purple-light',
};

export default function AlertsPage() {
  const [filter, setFilter] = useState<FilterType>('all');
  const [alerts, setAlerts] = useState(mockAlerts);

  const filters: { key: FilterType; label: string; count?: number }[] = [
    { key: 'all', label: 'All', count: alerts.length },
    { key: 'unread', label: 'Unread', count: alerts.filter((a) => !a.acknowledged).length },
    { key: 'critical', label: 'Critical', count: alerts.filter((a) => a.severity === 'critical').length },
    { key: 'medication', label: 'Medication', count: alerts.filter((a) => a.type === 'medication').length },
    { key: 'health', label: 'Health', count: alerts.filter((a) => a.type === 'health').length },
  ];

  const filtered = alerts.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !a.acknowledged;
    if (filter === 'critical') return a.severity === 'critical';
    return a.type === filter;
  });

  function acknowledge(id: string) {
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, acknowledged: true } : a));
    toast.success('Alert acknowledged');
  }

  function acknowledgeAll() {
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    toast.success('All alerts acknowledged');
  }

  const unreadCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-6">
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-health-red-light rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5 text-health-red" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Alerts</h1>
              <p className="text-muted-foreground text-sm">
                {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount !== 1 ? 's' : ''}` : 'All caught up!'}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={acknowledgeAll}
              className="flex items-center gap-2 text-sm text-primary border border-primary/30 px-4 py-2 rounded-xl hover:bg-primary/5 transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              Acknowledge all
            </button>
          )}
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
                filter === f.key
                  ? 'bg-primary text-white'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
              )}
            >
              {f.label}
              {f.count !== undefined && (
                <span className={cn(
                  'text-xs px-1.5 py-0.5 rounded-full',
                  filter === f.key ? 'bg-white/20 text-white' : 'bg-secondary text-muted-foreground'
                )}>
                  {f.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Alert list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <motion.div
            initial="hidden" animate="visible" variants={fadeUp}
            className="text-center py-16 text-muted-foreground"
          >
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-health-green" />
            <p className="font-medium">No alerts in this category</p>
          </motion.div>
        ) : (
          filtered.map((alert, i) => {
            const Icon = alertTypeIcon[alert.type] || Bell;
            const colorClass = alertTypeColor[alert.type] || 'text-muted-foreground bg-secondary';
            return (
              <motion.div
                key={alert.id}
                initial="hidden" animate="visible" custom={i * 0.15} variants={fadeUp}
              >
                <Card className={cn(
                  'transition-all',
                  !alert.acknowledged && alert.severity === 'critical' && 'border-health-red/30 bg-health-red-light/30',
                  !alert.acknowledged && alert.severity === 'high' && 'border-health-amber/30',
                  alert.acknowledged && 'opacity-60'
                )}>
                  <CardContent className="p-5">
                    <div className="flex gap-4">
                      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', colorClass)}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-foreground">{alert.patientName}</span>
                            <Badge variant={
                              alert.severity === 'critical' ? 'critical' :
                              alert.severity === 'high' ? 'destructive' :
                              alert.severity === 'medium' ? 'warning' : 'muted'
                            }>
                              {alert.severity}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                            {formatRelativeTime(alert.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed mb-3">{alert.message}</p>
                        <div className="flex items-center gap-3">
                          {!alert.acknowledged ? (
                            <button
                              onClick={() => acknowledge(alert.id)}
                              className="text-xs font-medium text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Acknowledge
                            </button>
                          ) : (
                            <span className="text-xs text-health-green flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Acknowledged
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground capitalize">
                            {alert.type.replace('_', ' ')} alert
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
