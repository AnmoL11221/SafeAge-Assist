'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User, Bell, Shield, Palette, Phone, Lock,
  Save, ChevronRight, Check, Volume2, Eye,
  Smartphone, Globe, Trash2, LogOut, AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { mockCurrentUser } from '@/lib/mock-data';
import { toast } from 'sonner';

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] },
  }),
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={cn(
        'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
        checked ? 'bg-primary' : 'bg-border'
      )}
    >
      <span className={cn(
        'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform',
        checked ? 'translate-x-5' : 'translate-x-0'
      )} />
    </button>
  );
}

function SettingRow({
  label, description, children, last = false
}: { label: string; description?: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 py-4', !last && 'border-b border-border')}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description && <div className="text-xs text-muted-foreground mt-0.5">{description}</div>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

const sections = [
  { id: 'profile',        label: 'Profile',             icon: User,       color: 'bg-primary/10 text-primary' },
  { id: 'notifications',  label: 'Notifications',       icon: Bell,       color: 'bg-health-amber-light text-health-amber' },
  { id: 'accessibility',  label: 'Accessibility',       icon: Eye,        color: 'bg-health-purple-light text-health-purple' },
  { id: 'emergency',      label: 'Emergency Contacts',  icon: Phone,      color: 'bg-health-red-light text-health-red' },
  { id: 'security',       label: 'Security',            icon: Lock,       color: 'bg-health-green-light text-health-green' },
  { id: 'account',        label: 'Account',             icon: Shield,     color: 'bg-secondary text-muted-foreground' },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile');
  const [saved, setSaved] = useState(false);

  // Profile state
  const [profile, setProfile] = useState({
    name: mockCurrentUser.name,
    email: mockCurrentUser.email,
    phone: mockCurrentUser.phone || '',
  });

  // Notification prefs
  const [notifs, setNotifs] = useState({
    emailAlerts: true,
    smsAlerts: true,
    pushAlerts: true,
    weeklyReport: true,
    medicationReminders: true,
    healthAlerts: true,
    emergencyOnly: false,
    quietHoursEnabled: true,
    quietFrom: '22:00',
    quietTo: '07:00',
  });

  // Accessibility
  const [a11y, setA11y] = useState({
    largeText: false,
    highContrast: false,
    reduceMotion: false,
    voiceEnabled: true,
    screenReader: false,
  });

  // Emergency contacts
  const [contacts, setContacts] = useState([
    { id: '1', name: 'Sarah Johnson', relation: 'Daughter', phone: '+1 (555) 234-5678', primary: true },
    { id: '2', name: 'Dr. Michael Reed', relation: 'Primary Physician', phone: '+1 (555) 876-5432', primary: false },
  ]);

  // Security
  const [security, setSecurity] = useState({
    twoFactor: false,
    sessionTimeout: '24h',
    loginNotifications: true,
  });

  function handleSave() {
    setSaved(true);
    toast.success('Settings saved successfully');
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar nav */}
      <aside className="hidden md:block w-64 border-r border-border bg-card p-4 space-y-1 min-h-screen">
        <div className="section-label px-3 mb-3">Settings</div>
        {sections.map(s => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left',
                activeSection === s.id
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
              )}
            >
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', s.color)}>
                <Icon className="w-4 h-4" />
              </div>
              {s.label}
            </button>
          );
        })}
      </aside>

      {/* Mobile section tabs */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-40 flex overflow-x-auto gap-1 p-2">
        {sections.map(s => {
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              onClick={() => setActiveSection(s.id)}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-xs font-medium flex-shrink-0 transition-all',
                activeSection === s.id ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
              )}
            >
              <Icon className="w-4 h-4" />
              {s.label.split(' ')[0]}
            </button>
          );
        })}
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto pb-24 md:pb-0">
        <div className="max-w-2xl mx-auto p-6 md:p-8 space-y-6">
          {/* ── PROFILE ── */}
          {activeSection === 'profile' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Profile</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Your personal information and account details</p>
              </div>

              {/* Avatar */}
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary flex-shrink-0">
                    {profile.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground">{profile.name}</div>
                    <div className="text-sm text-muted-foreground">{mockCurrentUser.role === 'caregiver' ? 'Caregiver' : 'Elderly User'}</div>
                    <Badge variant="success" className="mt-1.5">Account active</Badge>
                  </div>
                  <button className="text-sm text-primary hover:text-primary/80 transition-colors font-medium">
                    Change photo
                  </button>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-4">
                  {[
                    { label: 'Full name', key: 'name', type: 'text', placeholder: 'Your full name' },
                    { label: 'Email address', key: 'email', type: 'email', placeholder: 'your@email.com' },
                    { label: 'Phone number', key: 'phone', type: 'tel', placeholder: '+1 (555) 000-0000' },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block text-sm font-medium text-foreground mb-1.5">{field.label}</label>
                      <input
                        type={field.type}
                        value={profile[field.key as keyof typeof profile]}
                        onChange={e => setProfile(p => ({ ...p, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-foreground placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── NOTIFICATIONS ── */}
          {activeSection === 'notifications' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Control how and when you receive alerts</p>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">Alert Channels</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Email alerts" description="Receive alerts via email">
                    <Toggle checked={notifs.emailAlerts} onChange={v => setNotifs(n => ({ ...n, emailAlerts: v }))} />
                  </SettingRow>
                  <SettingRow label="SMS alerts" description="Text messages for critical events">
                    <Toggle checked={notifs.smsAlerts} onChange={v => setNotifs(n => ({ ...n, smsAlerts: v }))} />
                  </SettingRow>
                  <SettingRow label="Push notifications" description="Browser and mobile push alerts" last>
                    <Toggle checked={notifs.pushAlerts} onChange={v => setNotifs(n => ({ ...n, pushAlerts: v }))} />
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Alert Types</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Medication reminders" description="Missed or upcoming doses">
                    <Toggle checked={notifs.medicationReminders} onChange={v => setNotifs(n => ({ ...n, medicationReminders: v }))} />
                  </SettingRow>
                  <SettingRow label="Health alerts" description="Vitals outside normal range">
                    <Toggle checked={notifs.healthAlerts} onChange={v => setNotifs(n => ({ ...n, healthAlerts: v }))} />
                  </SettingRow>
                  <SettingRow label="Weekly reports" description="Automated health summaries">
                    <Toggle checked={notifs.weeklyReport} onChange={v => setNotifs(n => ({ ...n, weeklyReport: v }))} />
                  </SettingRow>
                  <SettingRow label="Emergency only" description="Suppress all non-critical alerts" last>
                    <Toggle checked={notifs.emergencyOnly} onChange={v => setNotifs(n => ({ ...n, emergencyOnly: v }))} />
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Quiet Hours</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Enable quiet hours" description="Suppress non-emergency notifications">
                    <Toggle checked={notifs.quietHoursEnabled} onChange={v => setNotifs(n => ({ ...n, quietHoursEnabled: v }))} />
                  </SettingRow>
                  {notifs.quietHoursEnabled && (
                    <div className="flex items-center gap-3 mt-4">
                      <div className="flex-1">
                        <label className="block text-xs text-muted-foreground mb-1">From</label>
                        <input type="time" value={notifs.quietFrom} onChange={e => setNotifs(n => ({ ...n, quietFrom: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs text-muted-foreground mb-1">Until</label>
                        <input type="time" value={notifs.quietTo} onChange={e => setNotifs(n => ({ ...n, quietTo: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── ACCESSIBILITY ── */}
          {activeSection === 'accessibility' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Accessibility</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Customize the experience to your needs</p>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">Display</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Large text" description="Increase font sizes across the app">
                    <Toggle checked={a11y.largeText} onChange={v => { setA11y(a => ({ ...a, largeText: v })); toast.info(v ? 'Large text enabled' : 'Large text disabled'); }} />
                  </SettingRow>
                  <SettingRow label="High contrast" description="Improve visibility with stronger contrast">
                    <Toggle checked={a11y.highContrast} onChange={v => setA11y(a => ({ ...a, highContrast: v }))} />
                  </SettingRow>
                  <SettingRow label="Reduce motion" description="Minimize animations and transitions" last>
                    <Toggle checked={a11y.reduceMotion} onChange={v => setA11y(a => ({ ...a, reduceMotion: v }))} />
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Voice & Audio</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Voice assistant" description="Enable AI voice companion">
                    <Toggle checked={a11y.voiceEnabled} onChange={v => setA11y(a => ({ ...a, voiceEnabled: v }))} />
                  </SettingRow>
                  <SettingRow label="Screen reader support" description="Optimize for assistive technologies" last>
                    <Toggle checked={a11y.screenReader} onChange={v => setA11y(a => ({ ...a, screenReader: v }))} />
                  </SettingRow>
                </CardContent>
              </Card>

              <Card className="gradient-health border-primary/10">
                <CardContent className="p-5 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    Accessibility settings take effect immediately. Contact your caregiver if you need help adjusting these preferences.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── EMERGENCY CONTACTS ── */}
          {activeSection === 'emergency' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Emergency Contacts</h1>
                <p className="text-muted-foreground text-sm mt-0.5">People who will be notified in emergencies</p>
              </div>

              <div className="space-y-3">
                {contacts.map((contact, i) => (
                  <Card key={contact.id} className={cn(contact.primary && 'ring-1 ring-primary/20 border-primary/20')}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold flex-shrink-0">
                            {contact.name.split(' ').map(n => n[0]).join('').slice(0,2)}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground flex items-center gap-2">
                              {contact.name}
                              {contact.primary && <Badge variant="default" className="text-xs">Primary</Badge>}
                            </div>
                            <div className="text-sm text-muted-foreground">{contact.relation}</div>
                            <div className="text-sm text-foreground mt-0.5">{contact.phone}</div>
                          </div>
                        </div>
                        <button className="text-sm text-primary hover:text-primary/80 transition-colors font-medium flex-shrink-0">
                          Edit
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <button
                onClick={() => toast.info('Contact form coming soon')}
                className="w-full border-2 border-dashed border-border rounded-2xl py-4 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all font-medium"
              >
                + Add emergency contact
              </button>

              <Card className="gradient-emergency border-health-red/10">
                <CardContent className="p-4 flex gap-3">
                  <Phone className="w-5 h-5 text-health-red flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-foreground text-sm mb-0.5">Emergency Services</div>
                    <p className="text-xs text-muted-foreground">In a life-threatening emergency, always call 911 first. SafeAge Assist will also notify your contacts automatically.</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── SECURITY ── */}
          {activeSection === 'security' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Security</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Protect your account and data</p>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">Authentication</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Two-factor authentication" description="Extra security on login">
                    <Toggle checked={security.twoFactor} onChange={v => { setSecurity(s => ({ ...s, twoFactor: v })); toast.success(v ? '2FA enabled' : '2FA disabled'); }} />
                  </SettingRow>
                  <SettingRow label="Login notifications" description="Email when a new device signs in" last>
                    <Toggle checked={security.loginNotifications} onChange={v => setSecurity(s => ({ ...s, loginNotifications: v }))} />
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Session</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0">
                  <SettingRow label="Session timeout" description="Auto sign-out after inactivity" last>
                    <select
                      value={security.sessionTimeout}
                      onChange={e => setSecurity(s => ({ ...s, sessionTimeout: e.target.value }))}
                      className="text-sm border border-border rounded-xl px-3 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="1h">1 hour</option>
                      <option value="8h">8 hours</option>
                      <option value="24h">24 hours</option>
                      <option value="never">Never</option>
                    </select>
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-3">
                  <button
                    onClick={() => toast.info('Password reset email sent')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-secondary transition-all text-sm font-medium text-foreground"
                  >
                    <div className="flex items-center gap-2"><Lock className="w-4 h-4 text-muted-foreground" /> Change password</div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => toast.info('All other sessions have been signed out')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-secondary transition-all text-sm font-medium text-foreground"
                  >
                    <div className="flex items-center gap-2"><Smartphone className="w-4 h-4 text-muted-foreground" /> Sign out all other devices</div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── ACCOUNT ── */}
          {activeSection === 'account' && (
            <motion.div initial="hidden" animate="visible" variants={fadeUp} className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Account</h1>
                <p className="text-muted-foreground text-sm mt-0.5">Manage your account and data</p>
              </div>

              <Card>
                <CardContent className="p-5 space-y-1">
                  <SettingRow label="Account type" description="Your current role">
                    <Badge variant="default" className="capitalize">{mockCurrentUser.role}</Badge>
                  </SettingRow>
                  <SettingRow label="Member since" description="Account creation date">
                    <span className="text-sm text-muted-foreground">November 2024</span>
                  </SettingRow>
                  <SettingRow label="Data region" description="Where your data is stored" last>
                    <span className="text-sm text-muted-foreground flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" />US East</span>
                  </SettingRow>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base text-health-amber">Data & Privacy</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0 space-y-2">
                  <button
                    onClick={() => toast.info('Your data export will be ready in 24 hours')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-secondary transition-all text-sm font-medium text-foreground"
                  >
                    <span>Export my data</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </button>
                </CardContent>
              </Card>

              <Card className="border-health-red/20">
                <CardHeader><CardTitle className="text-base text-health-red">Danger Zone</CardTitle></CardHeader>
                <CardContent className="px-5 pb-5 pt-0 space-y-2">
                  <button
                    onClick={() => toast.error('Please contact support to delete your account')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-health-red/20 bg-health-red-light hover:bg-health-red/10 transition-all text-sm font-medium text-health-red"
                  >
                    <div className="flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete account</div>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toast.info('Signed out successfully')}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:bg-secondary transition-all text-sm font-medium text-muted-foreground"
                  >
                    <div className="flex items-center gap-2"><LogOut className="w-4 h-4" /> Sign out</div>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Save button — shown for sections with editable fields */}
          {['profile', 'notifications', 'accessibility', 'security'].includes(activeSection) && (
            <motion.div initial="hidden" animate="visible" custom={9} variants={fadeUp}>
              <button
                onClick={handleSave}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-medium text-base transition-all',
                  saved
                    ? 'bg-health-green text-white'
                    : 'bg-primary text-white hover:bg-primary/90'
                )}
              >
                {saved ? <><Check className="w-5 h-5" /> Saved!</> : <><Save className="w-5 h-5" /> Save changes</>}
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
