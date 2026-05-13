'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Heart, LayoutDashboard, Pill, Activity, Mic,
  Users, Bell, FileText, Settings, LogOut,
  ChevronRight, Calendar, Shield, Smile
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: number;
}

interface SidebarProps {
  role: 'elderly' | 'caregiver';
  userName: string;
  userAvatar?: string;
}

const elderlyNav: NavItem[] = [
  { label: 'Home',            href: '/elderly',              icon: LayoutDashboard },
  { label: 'Medications',     href: '/elderly/medications',  icon: Pill            },
  { label: 'My Health',       href: '/elderly/health',       icon: Activity        },
  { label: 'Reminders',       href: '/elderly/reminders',    icon: Calendar        },
  { label: 'Wellness',        href: '/elderly/wellness',     icon: Smile           },
  { label: 'Safety & SOS',    href: '/elderly/safety',       icon: Shield          },
  { label: 'Voice Assistant', href: '/elderly/voice',        icon: Mic             },
];

const caregiverNav: NavItem[] = [
  { label: 'Dashboard',  href: '/caregiver',          icon: LayoutDashboard },
  { label: 'Patients',   href: '/caregiver/patients', icon: Users           },
  { label: 'Alerts',     href: '/caregiver/alerts',   icon: Bell, badge: 3  },
  { label: 'Reports',    href: '/caregiver/reports',  icon: FileText        },
];

export function Sidebar({ role, userName, userAvatar }: SidebarProps) {
  const pathname = usePathname();
  const nav = role === 'elderly' ? elderlyNav : caregiverNav;
  const initials = userName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <aside className="hidden md:flex flex-col w-64 min-h-screen bg-card border-r border-border">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center">
            <Heart className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <div>
            <div className="font-semibold text-foreground text-sm">SafeAge Assist</div>
            <div className="text-xs text-muted-foreground capitalize">{role} view</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <div className="section-label px-3 mb-3">Menu</div>
        {nav.map((item) => {
          const Icon = item.icon;
          const isRoot = item.href === '/caregiver' || item.href === '/elderly';
          const active = isRoot ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/70'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon className={cn('w-4 h-4', active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')} />
                {item.label}
              </div>
              {item.badge ? (
                <span className="w-5 h-5 text-xs font-semibold bg-health-red text-white rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              ) : (
                active && <ChevronRight className="w-3.5 h-3.5 text-primary" />
              )}
            </Link>
          );
        })}

        <div className="section-label px-3 mt-6 mb-3">Account</div>
        <Link
          href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-all"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-secondary/50 cursor-pointer transition-all group">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 text-sm font-semibold text-primary">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-foreground text-sm truncate">{userName}</div>
            <div className="text-xs text-muted-foreground capitalize">{role}</div>
          </div>
          <button className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
