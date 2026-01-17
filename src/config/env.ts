/**
 * Environment Configuration
 * 
 * Centralized environment variables with type safety and validation.
 * All environment-specific configs should be defined here.
 */

// Environment types
type Environment = 'development' | 'staging' | 'production';

// Determine current environment
const getEnvironment = (): Environment => {
  if (import.meta.env.PROD) {
    return (import.meta.env.VITE_ENVIRONMENT as Environment) || 'production';
  }
  return 'development';
};

// Validate required env vars in production
const validateEnv = () => {
  const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];
  const missing = required.filter(key => !import.meta.env[key]);
  
  if (missing.length > 0 && import.meta.env.PROD) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

validateEnv();

export const ENV = {
  // Environment
  ENVIRONMENT: getEnvironment(),
  IS_DEV: import.meta.env.DEV,
  IS_PROD: import.meta.env.PROD,
  IS_STAGING: getEnvironment() === 'staging',
  
  // App Configuration
  APP_NAME: 'HealthGuard AI',
  APP_VERSION: import.meta.env.VITE_APP_VERSION || '1.0.0',
  BUILD_TIME: import.meta.env.VITE_BUILD_TIME || new Date().toISOString(),
  
  // API Configuration
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || '/api',
  API_TIMEOUT: Number(import.meta.env.VITE_API_TIMEOUT) || 30000,
  
  // Supabase Configuration
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
  SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID || '',
  
  // Feature Flags
  FEATURES: {
    VOICE_INPUT: import.meta.env.VITE_ENABLE_VOICE_INPUT !== 'false',
    ANALYTICS: import.meta.env.VITE_ENABLE_ANALYTICS === 'true',
    ERROR_MONITORING: import.meta.env.VITE_ENABLE_ERROR_MONITORING !== 'false',
    DEBUG_MODE: import.meta.env.VITE_DEBUG_MODE === 'true',
    MAINTENANCE_MODE: import.meta.env.VITE_MAINTENANCE_MODE === 'true',
  },
  
  // Performance Configuration
  PERFORMANCE: {
    // Lazy load threshold in ms
    LAZY_LOAD_DELAY: Number(import.meta.env.VITE_LAZY_LOAD_DELAY) || 100,
    // Max concurrent API requests
    MAX_CONCURRENT_REQUESTS: Number(import.meta.env.VITE_MAX_CONCURRENT_REQUESTS) || 6,
    // Cache TTL in seconds
    CACHE_TTL: Number(import.meta.env.VITE_CACHE_TTL) || 300,
  },
  
  // Error Monitoring
  MONITORING: {
    SAMPLE_RATE: Number(import.meta.env.VITE_ERROR_SAMPLE_RATE) || 1.0,
    MAX_ERRORS_PER_SESSION: Number(import.meta.env.VITE_MAX_ERRORS_PER_SESSION) || 10,
  },
  
  // External Services (URLs only - secrets stored in Cloud)
  SERVICES: {
    HEALTH_API_URL: import.meta.env.VITE_HEALTH_API_URL || '',
  },
} as const;

// Type exports for use throughout the app
export type EnvConfig = typeof ENV;
export type FeatureFlags = typeof ENV.FEATURES;
