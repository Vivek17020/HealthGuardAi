/**
 * Error Monitoring System
 * 
 * Centralized error tracking with environment-aware logging,
 * user session context, and performance monitoring.
 */

import { ENV } from '@/config/env';

// Error severity levels
type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

interface ErrorContext {
  component?: string;
  action?: string;
  userId?: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
}

interface PerformanceMetric {
  name: string;
  value: number;
  unit: 'ms' | 'bytes' | 'count';
  tags?: Record<string, string>;
}

// Session tracking
const SESSION_ID = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
let errorCount = 0;

// Error queue for batching
const errorQueue: Array<{
  error: Error;
  severity: ErrorSeverity;
  context: ErrorContext;
  timestamp: string;
}> = [];

/**
 * Initialize error monitoring
 */
export function initErrorMonitoring(): void {
  if (!ENV.FEATURES.ERROR_MONITORING) {
    console.info('[ErrorMonitor] Error monitoring disabled');
    return;
  }

  // Global error handler
  window.onerror = (message, source, lineno, colno, error) => {
    captureError(error || new Error(String(message)), 'error', {
      component: 'global',
      metadata: { source, lineno, colno },
    });
    return false;
  };

  // Unhandled promise rejection handler
  window.onunhandledrejection = (event) => {
    captureError(
      event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
      'error',
      { component: 'promise', action: 'unhandled_rejection' }
    );
  };

  // Performance observer for long tasks
  if ('PerformanceObserver' in window) {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 100) {
            trackPerformance({
              name: 'long_task',
              value: entry.duration,
              unit: 'ms',
              tags: { type: entry.entryType },
            });
          }
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    } catch {
      // PerformanceObserver not fully supported
    }
  }

  console.info('[ErrorMonitor] Error monitoring initialized', { sessionId: SESSION_ID });
}

/**
 * Capture and log an error
 */
export function captureError(
  error: Error,
  severity: ErrorSeverity = 'error',
  context: ErrorContext = {}
): void {
  // Check if we should sample this error
  if (Math.random() > ENV.MONITORING.SAMPLE_RATE) {
    return;
  }

  // Rate limit errors per session
  if (errorCount >= ENV.MONITORING.MAX_ERRORS_PER_SESSION) {
    if (errorCount === ENV.MONITORING.MAX_ERRORS_PER_SESSION) {
      console.warn('[ErrorMonitor] Max errors per session reached, suppressing further errors');
      errorCount++;
    }
    return;
  }
  errorCount++;

  const errorEntry = {
    error,
    severity,
    context: {
      ...context,
      sessionId: SESSION_ID,
    },
    timestamp: new Date().toISOString(),
  };

  // Queue error for potential batching
  errorQueue.push(errorEntry);

  // Log based on environment
  if (ENV.IS_DEV || ENV.FEATURES.DEBUG_MODE) {
    const logMethod = severity === 'critical' || severity === 'error' ? 'error' : 'warn';
    console[logMethod](`[${severity.toUpperCase()}]`, error.message, {
      stack: error.stack,
      context,
      sessionId: SESSION_ID,
    });
  } else {
    // In production, log minimal info
    console.error(`[${severity}] ${error.message}`);
  }

  // TODO: Send to external monitoring service (e.g., Sentry, LogRocket)
  // This would be implemented when integrating with a monitoring service
  // sendToMonitoringService(errorEntry);
}

/**
 * Track performance metrics
 */
export function trackPerformance(metric: PerformanceMetric): void {
  if (!ENV.FEATURES.ANALYTICS) {
    return;
  }

  if (ENV.IS_DEV || ENV.FEATURES.DEBUG_MODE) {
    console.debug('[Performance]', metric.name, `${metric.value}${metric.unit}`, metric.tags);
  }

  // TODO: Send to analytics service
  // sendToAnalytics('performance', metric);
}

/**
 * Track user actions for debugging
 */
export function trackAction(action: string, metadata?: Record<string, unknown>): void {
  if (!ENV.FEATURES.ANALYTICS) {
    return;
  }

  if (ENV.IS_DEV || ENV.FEATURES.DEBUG_MODE) {
    console.debug('[Action]', action, metadata);
  }
}

/**
 * Create error boundary context for React components
 */
export function createComponentErrorContext(componentName: string): ErrorContext {
  return {
    component: componentName,
    sessionId: SESSION_ID,
  };
}

/**
 * Flush error queue (for graceful shutdown or batch sending)
 */
export function flushErrorQueue(): typeof errorQueue {
  const errors = [...errorQueue];
  errorQueue.length = 0;
  return errors;
}

/**
 * Get session info for debugging
 */
export function getSessionInfo() {
  return {
    sessionId: SESSION_ID,
    errorCount,
    environment: ENV.ENVIRONMENT,
    appVersion: ENV.APP_VERSION,
  };
}
