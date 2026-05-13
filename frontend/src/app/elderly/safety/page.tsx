'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Shield, AlertTriangle, Phone, CheckCircle2,
  MapPin, Clock, Activity, User, PhoneCall,
  Heart, Info, ChevronRight, X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { mockPatients } from '@/lib/mock-data';
import { formatRelativeTime, cn } from '@/lib/utils';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

const emergencyContacts = [
  { id: '1', name: 'Sarah Johnson', relation: 'Daughter (Caregiver)', phone: '+1 (555) 234-5678', avatar: '👩', primary: true  },
  { id: '2', name: 'Dr. Michael Reed',relation: 'Primary Physician',    phone: '+1 (555) 876-5432', avatar: '👨‍⚕️', primary: false },
  { id: '3', name: 'Emergency Services', relation: '911',               phone: '911',               avatar: '🚑', primary: false },
];

const safetyHistory = [
  { id: '1', type: 'check-in',    label: 'Wellness check-in',         time: new Date(Date.now() - 2 * 3600000).toISOString(),   location: 'Living Room', status: 'ok'      },
  { id: '2', type: 'sos',         label: 'SOS button pressed',         time: new Date(Date.now() - 3 * 24 * 3600000).toISOString(), location: 'Bedroom',     status: 'resolved'},
  { id: '3', type: 'inactivity',  label: 'Inactivity alert',           time: new Date(Date.now() - 5 * 24 * 3600000).toISOString(), location: 'Kitchen',     status: 'resolved'},
  { id: '4', type: 'check-in',    label: 'Morning wellness check',     time: new Date(Date.now() - 6 * 24 * 3600000).toISOString(), location: 'Bedroom',     status: 'ok'      },
];

function SOSModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-card rounded-3xl p-8 max-w-sm w-full shadow-2xl"
      >
        <div className="w-16 h-16 bg-health-red-light rounded-3xl flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="w-8 h-8 text-health-red" />
        </div>
        <h2 className="text-2xl font-bold text-foreground text-center mb-2">Send Emergency Alert?</h2>
        <p className="text-muted-foreground text-center text-sm mb-7">
          This will immediately notify your caregiver Sarah and log an emergency event. Only press if you need urgent help.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 rounded-2xl border border-border text-foreground font-medium hover:bg-secondary transition-all"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3.5 rounded-2xl bg-health-red text-white font-bold text-lg hover:bg-health-red/90 transition-all active:scale-95"
          >
            SEND SOS
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function SafetyPage() {
  const [showSOSModal, setShowSOSModal] = useState(false);
  const [sosActive, setSosActive] = useState(false);
  const patient = mockPatients[0];
  const s = patient.latestSafety!;

  function handleSOSConfirm() {
    setShowSOSModal(false);
    setSosActive(true);
    toast.error('Emergency alert sent!', {
      duration: 8000,
      description: 'Sarah Johnson has been notified and will call you shortly. Stay calm.',
    });
    setTimeout(() => setSosActive(false), 10000);
  }

  function callContact(name: string, phone: string) {
    if (phone === '911') {
      toast.error('Calling 911 — Emergency services', { description: 'Stay on the line and describe your emergency.' });
    } else {
      toast.success(`Calling ${name}…`, { description: phone });
    }
  }

  const historyConfig = {
    'check-in':  { color: 'text-health-green',  bg: 'bg-health-green-light',  icon: CheckCircle2   },
    'sos':       { color: 'text-health-red',     bg: 'bg-health-red-light',    icon: AlertTriangle  },
    'inactivity':{ color: 'text-health-amber',   bg: 'bg-health-amber-light',  icon: Clock          },
  };

  return (
    <>
      <AnimatePresence>
        {showSOSModal && (
          <SOSModal onClose={() => setShowSOSModal(false)} onConfirm={handleSOSConfirm} />
        )}
      </AnimatePresence>

      <div className="elderly-view p-6 md:p-8 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <motion.div initial="hidden" animate="visible" variants={fadeUp}>
          <h1 className="text-elderly-3xl font-bold text-foreground mb-1">Safety & SOS</h1>
          <p className="text-muted-foreground text-elderly-base">Emergency controls and safety status</p>
        </motion.div>

        {/* Big SOS button */}
        <motion.div initial="hidden" animate="visible" custom={1} variants={fadeUp}>
          <Card className="overflow-hidden gradient-emergency border-health-red/20">
            <CardContent className="p-8 flex flex-col items-center gap-6">
              <div className="text-center">
                <h2 className="text-elderly-2xl font-bold text-foreground mb-1">Emergency SOS</h2>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Press if you need immediate help. Your caregiver will be notified right away and an alert will be logged.
                </p>
              </div>

              <div className="relative">
                {sosActive && (
                  <span className="absolute inset-0 rounded-full bg-health-red animate-ping opacity-25" style={{ borderRadius: '9999px' }} />
                )}
                <motion.button
                  onClick={() => setShowSOSModal(true)}
                  whileTap={{ scale: 0.93 }}
                  className={cn(
                    'relative w-36 h-36 rounded-full flex flex-col items-center justify-center gap-2 transition-all font-bold text-white shadow-emergency',
                    sosActive ? 'bg-health-red/70' : 'bg-health-red hover:bg-health-red/90'
                  )}
                >
                  <AlertTriangle className="w-10 h-10" />
                  <span className="text-xl font-black tracking-wide">SOS</span>
                </motion.button>
              </div>

              {sosActive && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-health-red-light border border-health-red/30 rounded-2xl px-6 py-3 text-health-red font-semibold text-center"
                >
                  🚨 Alert sent — Sarah has been notified
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Current safety status */}
        <motion.div initial="hidden" animate="visible" custom={2} variants={fadeUp}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-elderly-lg flex items-center gap-2">
                  <Shield className="w-5 h-5 text-health-green" /> Safety Status
                </CardTitle>
                <Badge variant="success">All clear</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {[
                { label: 'Current Location',  value: s.location || 'Living Room', icon: MapPin,     color: 'text-primary'         },
                { label: 'Movement',           value: s.movementActivity || 'Walking', icon: Activity, color: 'text-health-green' },
                { label: 'Fall Detection',     value: s.fallDetected ? 'Fall detected!' : 'No falls today', icon: Shield, color: s.fallDetected ? 'text-health-red' : 'text-health-green' },
                { label: 'Last Check-in',      value: formatRelativeTime(s.timestamp), icon: Clock,  color: 'text-muted-foreground'},
              ].map(item => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="bg-secondary rounded-2xl p-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1.5">
                      <Icon className="w-3.5 h-3.5" /> {item.label}
                    </div>
                    <div className={cn('font-semibold text-base', item.color)}>{item.value}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Emergency contacts */}
        <motion.div initial="hidden" animate="visible" custom={3} variants={fadeUp}>
          <h2 className="text-elderly-xl font-semibold text-foreground mb-3">Emergency Contacts</h2>
          <div className="space-y-3">
            {emergencyContacts.map(contact => (
              <Card key={contact.id} className={cn(contact.primary && 'ring-1 ring-primary/20 border-primary/20')}>
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-secondary rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">
                      {contact.avatar}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-elderly-base">{contact.name}</span>
                        {contact.primary && <Badge variant="default" className="text-xs">Primary</Badge>}
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">{contact.relation}</div>
                      <div className="text-sm text-foreground font-medium mt-0.5">{contact.phone}</div>
                    </div>
                    <button
                      onClick={() => callContact(contact.name, contact.phone)}
                      className={cn(
                        'w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all active:scale-90',
                        contact.phone === '911'
                          ? 'bg-health-red text-white hover:bg-health-red/90'
                          : 'bg-health-green-light text-health-green hover:bg-health-green/20'
                      )}
                    >
                      <PhoneCall className="w-6 h-6" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Safety history */}
        <motion.div initial="hidden" animate="visible" custom={4} variants={fadeUp}>
          <h2 className="text-elderly-xl font-semibold text-foreground mb-3">Recent Safety Events</h2>
          <div className="space-y-3">
            {safetyHistory.map(event => {
              const cfg = historyConfig[event.type as keyof typeof historyConfig] ?? historyConfig['check-in'];
              const Icon = cfg.icon;
              return (
                <Card key={event.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', cfg.bg)}>
                        <Icon className={cn('w-5 h-5', cfg.color)} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-foreground text-sm">{event.label}</div>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.location}</span>
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatRelativeTime(event.time)}</span>
                        </div>
                      </div>
                      <Badge variant={event.status === 'ok' ? 'success' : 'muted'} className="flex-shrink-0">
                        {event.status === 'ok' ? 'All good' : 'Resolved'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </motion.div>

        {/* Safety tip */}
        <motion.div initial="hidden" animate="visible" custom={5} variants={fadeUp}>
          <Card className="gradient-health border-primary/10">
            <CardContent className="p-5 flex gap-3">
              <Info className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-foreground text-sm mb-0.5">Safety Reminder</div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Always hold onto handrails when using stairs. Keep pathways clear of clutter, and use non-slip mats in the bathroom to prevent falls.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </>
  );
}
