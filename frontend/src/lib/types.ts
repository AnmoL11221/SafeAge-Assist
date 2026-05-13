export type UserRole = 'elderly' | 'caregiver';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  deviceId?: string;
  avatarUrl?: string;
  phone?: string;
  createdAt: string;
}

export interface HealthRecord {
  id: string;
  userId: string;
  timestamp: string;
  heartRate: number;
  heartRateAboveThreshold: boolean;
  bloodPressure: string;
  bloodPressureAboveThreshold: boolean;
  glucoseLevel: number;
  glucoseAboveThreshold: boolean;
  oxygenSaturation: number;
  spo2BelowThreshold: boolean;
  alertTriggered: boolean;
  caregiverNotified: boolean;
}

export interface MedicationReminder {
  id: string;
  userId: string;
  timestamp: string;
  reminderType: 'Medication' | 'Exercise' | 'Hydration' | 'Appointment';
  scheduledTime: string;
  reminderSent: boolean;
  acknowledged: boolean;
}

export interface SafetyRecord {
  id: string;
  userId: string;
  timestamp: string;
  movementActivity: string;
  fallDetected: boolean;
  impactForceLevel: string;
  postFallInactivityDuration: number;
  location: string;
  alertTriggered: boolean;
  caregiverNotified: boolean;
}

export interface Alert {
  id: string;
  userId: string;
  patientName: string;
  type: 'health' | 'fall' | 'medication' | 'emergency' | 'inactivity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: string;
  acknowledged: boolean;
  resolvedAt?: string;
}

export interface Patient {
  id: string;
  name: string;
  deviceId: string;
  age: number;
  avatarUrl?: string;
  location?: string;
  lastSeen: string;
  healthScore: number;
  status: 'stable' | 'attention' | 'critical';
  conditions: string[];
  medications: MedicationSummary[];
  latestHealth?: HealthRecord;
  latestSafety?: SafetyRecord;
  adherenceRate: number;
}

export interface MedicationSummary {
  name: string;
  dosage: string;
  frequency: string;
  times: string[];
  taken: boolean[];
}

export interface DailyWellnessSummary {
  date: string;
  medicationsTaken: number;
  medicationsTotal: number;
  activityMinutes: number;
  waterIntake: number;
  moodScore: number;
  healthScore: number;
  incidents: number;
}

export interface WeeklyReport {
  userId: string;
  weekStart: string;
  weekEnd: string;
  medicationAdherence: number;
  healthAlerts: number;
  fallDetections: number;
  averageHeartRate: number;
  averageGlucose: number;
  averageSpo2: number;
  activitySummary: string;
  aiInsights: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

export interface AgentStatus {
  name: string;
  status: 'active' | 'idle' | 'processing' | 'error';
  lastRun: string;
  tasksCompleted: number;
  currentTask?: string;
}

export interface VoiceSession {
  id: string;
  userId: string;
  startedAt: string;
  transcript: Array<{ role: 'user' | 'assistant'; text: string; timestamp: string }>;
  summary?: string;
}

export interface EmergencyEvent {
  id: string;
  userId: string;
  patientName: string;
  triggeredAt: string;
  type: 'sos' | 'fall' | 'health_critical' | 'inactivity';
  location?: string;
  resolvedAt?: string;
  respondedBy?: string;
  notes?: string;
}
