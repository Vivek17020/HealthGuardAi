import { Suspense, lazy, ComponentType } from 'react';
import { Loader2 } from 'lucide-react';

interface LazyLoadOptions {
  fallback?: React.ReactNode;
  delay?: number;
}

const DefaultFallback = () => (
  <div className="flex items-center justify-center min-h-[200px]">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

/**
 * Lazy load a component with optional delay and custom fallback
 */
export function lazyLoad<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyLoadOptions = {}
) {
  const { fallback = <DefaultFallback />, delay = 0 } = options;

  const LazyComponent = lazy(() => {
    if (delay > 0) {
      return Promise.all([
        importFn(),
        new Promise(resolve => setTimeout(resolve, delay))
      ]).then(([module]) => module);
    }
    return importFn();
  });

  return function LazyWrapper(props: React.ComponentProps<T>) {
    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

// Pre-defined lazy components for common pages
export const LazyChronicCare = lazyLoad(() => import('@/pages/ChronicCare'));
export const LazyCHWDashboard = lazyLoad(() => import('@/pages/CHWDashboard'));
export const LazyReminderDashboard = lazyLoad(() => import('@/pages/ReminderDashboard'));
