export type DosageType = 'pill' | 'capsule' | 'syringe' | 'liquid' | 'tablet' | 'inhaler' | 'drops' | 'powder';

export type TimeBlock = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  dosageType: DosageType;
  timeBlock: TimeBlock;
  scheduledTime: string; // e.g. "08:00 AM"
  contextTag: 'Before Food' | 'After Food' | 'With Food' | 'Empty Stomach' | 'Anytime';
  instructions?: string;
  isCustom?: boolean;
}

export interface TakenLog {
  id: string;
  medicationId: string;
  takenAt: string; // e.g., "08:30 AM"
  date: string; // YYYY-MM-DD
}
