// HealthGuard AI Type Definitions

export type Language = 'en' | 'hi' | 'mr' | 'ta' | 'te';

export interface LanguageOption {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
}

export interface Symptom {
  id: string;
  name: string;
  icon: string;
  category: SymptomCategory;
}

export type SymptomCategory = 
  | 'pain'
  | 'respiratory'
  | 'digestive'
  | 'skin'
  | 'general'
  | 'emergency';

export type TriageLevel = 
  | 'emergency'
  | 'urgent'
  | 'standard'
  | 'self-care';

export interface TriageResult {
  level: TriageLevel;
  recommendation: string;
  nextSteps: string[];
  shouldSeekCare: boolean;
}

export interface VoiceInputState {
  isListening: boolean;
  transcript: string;
  error: string | null;
  isSupported: boolean;
}

// API Types for future integration
export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface SymptomAssessmentRequest {
  symptoms: string[];
  duration?: string;
  severity?: number;
  additionalInfo?: string;
  language: Language;
}

export interface SymptomAssessmentResponse {
  triage: TriageResult;
  possibleConditions: string[];
  disclaimer: string;
}
