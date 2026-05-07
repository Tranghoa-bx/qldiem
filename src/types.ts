export type GradeType = 'ORAL' | '15MIN' | 'ONE_PERIOD' | 'GROUP_WORK' | 'PLUS_MINUS' | 'BEHAVIOR_POINT';

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  type: GradeType;
  value: number;
  date: string;
  note?: string;
  isAutoConverted?: boolean; // Indicates if this grade was created/modified by auto-conversion
}

export interface BehaviorPoint {
  id: string;
  studentId: string;
  subjectId: string;
  value: number; // +0.25, +0.5, -0.25, -0.5, -1.0
  reason: string;
  date: string;
  isConverted: boolean; // Has this point been used in a conversion?
  conversionId?: string;
}

export interface BehaviorConversion {
  id: string;
  studentId: string;
  subjectId: string;
  type: 'PLUS' | 'MINUS';
  value: number; // usually 1 or -1
  date: string;
  targetGradeId: string;
  pointIds: string[]; // references to BehaviorPoint IDs
}

export interface Student {
  id: string;
  name: string;
  classId: string;
  avatar?: string;
}

export interface Class {
  id: string;
  name: string;
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface AIAnalysis {
  id: string;
  studentId: string;
  summary: string;
  recommendations: string[];
  date: string;
}

export interface AppData {
  classes: Class[];
  subjects: Subject[];
  students: Student[];
  grades: Grade[];
  behaviorPoints: BehaviorPoint[];
  conversions: BehaviorConversion[];
  analyses: AIAnalysis[];
  settings: {
    theme: 'light' | 'dark';
    soundEnabled: boolean;
    autoSave: boolean;
    defaultModel: string;
  };
}
