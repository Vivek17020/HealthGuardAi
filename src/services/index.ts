// Centralized service exports for Supabase backend
export { triageService } from './triageService';
export { chronicCareService } from './chronicCareService';
export { aiLoggingService } from './aiLoggingService';
export { authService } from './authService';
export { storageService } from './storageService';

// Re-export types
export type { TriageSession, TriageRequest, TriageResult } from './triageService';
export type { ChronicCondition, CreateConditionRequest, ReminderLog } from './chronicCareService';
export type { AILog } from './aiLoggingService';
export type { UserRole, UserProfile } from './authService';
export type { UploadResult } from './storageService';
