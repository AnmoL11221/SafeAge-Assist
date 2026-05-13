import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isToday(d)) return `Today, ${format(d, 'h:mm a')}`;
  if (isYesterday(d)) return `Yesterday, ${format(d, 'h:mm a')}`;
  return format(d, 'MMM d, h:mm a');
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getHealthStatus(value: number, type: 'heartRate' | 'glucose' | 'spo2' | 'bp_systolic'): 'normal' | 'warning' | 'critical' {
  const thresholds = {
    heartRate: { low: 55, high: 100, critLow: 45, critHigh: 120 },
    glucose: { low: 70, high: 130, critLow: 55, critHigh: 180 },
    spo2: { low: 95, high: 100, critLow: 90, critHigh: 100 },
    bp_systolic: { low: 90, high: 130, critLow: 80, critHigh: 160 },
  };

  const t = thresholds[type];
  if (type === 'spo2') {
    if (value < t.critLow) return 'critical';
    if (value < t.low) return 'warning';
    return 'normal';
  }
  if (value < t.critLow || value > t.critHigh) return 'critical';
  if (value < t.low || value > t.high) return 'warning';
  return 'normal';
}

export function getMedicationAdherenceColor(percent: number): string {
  if (percent >= 85) return 'text-health-green';
  if (percent >= 65) return 'text-health-amber';
  return 'text-health-red';
}

export function parseBP(bp: string): { systolic: number; diastolic: number } | null {
  const match = bp.match(/(\d+)\/(\d+)/);
  if (!match) return null;
  return { systolic: parseInt(match[1]), diastolic: parseInt(match[2]) };
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.slice(0, length)}…` : str;
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
