import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, Cpu, Activity } from 'lucide-react';
import { checkBackendHealth } from '../../services/api';
import type { HealthResponse } from '../../types/api';

export const Header: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const data = await checkBackendHealth();
      setHealth(data);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Offline');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 border-b border-emerald-950/70 bg-[#09110d]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <Activity className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <span className="font-bold tracking-wider text-white text-base">
              e-RegragAI <span className="text-emerald-400 text-xs px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30 font-mono">V2.0</span>
            </span>
            <span className="hidden sm:inline-block ml-3 text-xs text-slate-400 font-mono tracking-tight border-l border-slate-800 pl-3">
              AI Football Intelligence Platform
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Backend Live Telemetry Status Pill */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-950/80 bg-[#060c09] text-xs font-mono">
          <Cpu className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400">FastAPI Backend:</span>
          {loading && !health ? (
            <span className="flex items-center gap-1.5 text-amber-400">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Probing
            </span>
          ) : health?.status === 'healthy' ? (
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              ONLINE ({health.system.python_version})
            </span>
          ) : (
            <span className="flex items-center gap-1 text-rose-400 font-medium" title={error || 'Unreachable'}>
              <AlertCircle className="w-3 h-3" />
              OFFLINE
            </span>
          )}
        </div>

        <button
          onClick={fetchHealth}
          title="Re-check backend health"
          className="p-1.5 rounded-md hover:bg-emerald-950/50 text-slate-400 hover:text-emerald-400 border border-transparent hover:border-emerald-500/20 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </header>
  );
};
