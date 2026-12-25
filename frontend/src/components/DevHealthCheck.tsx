/**
 * DevHealthCheck Component (Phase 1D)
 *
 * Development-only floating widget that shows backend connection status.
 * Appears as a small dot in the bottom-right corner:
 *   🟢 Green = connected
 *   🔴 Red = disconnected
 *   🟡 Yellow = checking
 *
 * Click to expand and see details (API URL, latency, timestamp).
 * Only rendered in development mode (import.meta.env.DEV).
 *
 * Usage in App.tsx:
 *   import DevHealthCheck from '@/components/DevHealthCheck';
 *   // inside JSX: <DevHealthCheck />
 */
import { useState, useEffect, useCallback } from 'react';
import { checkBackendHealth, type HealthCheckResult } from '@/services/healthService';

const HealthPanel = () => {
  const [result, setResult] = useState<HealthCheckResult | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const runCheck = useCallback(async () => {
    setIsChecking(true);
    const healthResult = await checkBackendHealth();
    setResult(healthResult);
    setIsChecking(false);
  }, []);

  // Check on mount, then every 30 seconds
  useEffect(() => {
    runCheck();
    const interval = setInterval(runCheck, 30_000);
    return () => clearInterval(interval);
  }, [runCheck]);

  const dotColor = isChecking
    ? 'bg-yellow-400'
    : result?.ok
      ? 'bg-green-500'
      : 'bg-red-500';

  return (
    <div className="fixed bottom-4 right-4 z-[9999] font-mono text-xs">
      {/* Expanded panel */}
      {isExpanded && result && (
        <div className="mb-2 w-72 rounded-lg border border-border bg-background p-3 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm">Backend Health</span>
            <button
              onClick={runCheck}
              disabled={isChecking}
              className="text-[10px] px-2 py-0.5 rounded bg-muted hover:bg-muted/80 transition-colors disabled:opacity-50"
            >
              {isChecking ? 'Checking...' : 'Refresh'}
            </button>
          </div>

          <div className="space-y-1.5 text-muted-foreground">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className={result.ok ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                {result.ok ? '✅ Connected' : '❌ Disconnected'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>API URL:</span>
              <span className="text-foreground truncate ml-2">{result.apiUrl}</span>
            </div>
            <div className="flex justify-between">
              <span>Latency:</span>
              <span className="text-foreground">{result.latencyMs}ms</span>
            </div>
            {result.timestamp && (
              <div className="flex justify-between">
                <span>Server time:</span>
                <span className="text-foreground">
                  {new Date(result.timestamp).toLocaleTimeString()}
                </span>
              </div>
            )}
            {result.error && (
              <div className="mt-2 p-2 rounded bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 text-[10px] break-words">
                {result.error}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dot indicator (always visible) */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-3.5 h-3.5 rounded-full ${dotColor} border-2 border-background shadow-md 
          hover:scale-125 transition-transform cursor-pointer float-right`}
        title={
          isChecking
            ? 'Checking backend...'
            : result?.ok
              ? `Connected (${result.latencyMs}ms)`
              : 'Backend disconnected'
        }
      />
    </div>
  );
};

// Only render in development
const DevHealthCheck = () => (import.meta.env.DEV ? <HealthPanel /> : null);

export default DevHealthCheck;
