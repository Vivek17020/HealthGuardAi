/**
 * Performance utilities for optimization
 */

import { ENV } from '@/config/env';
import { trackPerformance } from './errorMonitoring';

/**
 * Measure and track component render time
 */
export function measureRender(componentName: string): () => void {
  const start = performance.now();
  
  return () => {
    const duration = performance.now() - start;
    
    if (duration > 16) { // More than one frame (60fps)
      trackPerformance({
        name: 'slow_render',
        value: duration,
        unit: 'ms',
        tags: { component: componentName },
      });
    }
  };
}

/**
 * Debounce function for performance
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle function for performance
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Preload critical resources
 */
export function preloadCriticalResources(): void {
  // Preload critical fonts
  const fontLinks = [
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  ];

  fontLinks.forEach(href => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = href;
    document.head.appendChild(link);
  });
}

/**
 * Check if the device has reduced motion preference
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check if the device is on a slow connection
 */
export function isSlowConnection(): boolean {
  const connection = (navigator as any).connection;
  
  if (connection) {
    return connection.saveData || 
           connection.effectiveType === 'slow-2g' || 
           connection.effectiveType === '2g';
  }
  
  return false;
}

/**
 * Get optimized image quality based on connection
 */
export function getOptimalImageQuality(): number {
  if (isSlowConnection()) {
    return 60;
  }
  return 85;
}

/**
 * Report Web Vitals
 */
export function reportWebVitals(): void {
  if (!ENV.FEATURES.ANALYTICS) return;

  // Core Web Vitals
  if ('PerformanceObserver' in window) {
    // Largest Contentful Paint
    try {
      new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        trackPerformance({
          name: 'LCP',
          value: lastEntry.startTime,
          unit: 'ms',
        });
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch {}

    // First Input Delay
    try {
      new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach((entry: any) => {
          trackPerformance({
            name: 'FID',
            value: entry.processingStart - entry.startTime,
            unit: 'ms',
          });
        });
      }).observe({ type: 'first-input', buffered: true });
    } catch {}

    // Cumulative Layout Shift
    try {
      let clsValue = 0;
      new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries() as any[]) {
          if (!entry.hadRecentInput) {
            clsValue += entry.value;
          }
        }
        trackPerformance({
          name: 'CLS',
          value: clsValue,
          unit: 'count',
        });
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
  }
}
