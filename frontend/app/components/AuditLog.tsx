import React from 'react';
import { ScrollText, Ban, CheckCircle2, RefreshCw, Zap } from 'lucide-react';

const AuditLog = ({ logs, onRefresh }: { logs: any[], onRefresh: () => void }) => {
  return (
    <div className="flex flex-col h-full bg-card border-t border-border">
      <div className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <ScrollText className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Access Audit Log</h3>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
              Accountability & Traceability
            </p>
          </div>
        </div>
        <button 
          onClick={onRefresh}
          className="p-2 hover:bg-muted rounded-full transition-colors group"
        >
          <RefreshCw className="w-4 h-4 text-muted-foreground group-active:rotate-180 transition-transform duration-500" />
        </button>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Timestamp</th>
              <th className="py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Role</th>
              <th className="py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Resource</th>
              <th className="py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Outcome</th>
              <th className="py-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {(!logs || !Array.isArray(logs) || logs.length === 0) ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted-foreground italic">
                  No log entries found.
                </td>
              </tr>
            ) : (
              logs.map((log, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="py-3 text-muted-foreground">{log.timestamp}</td>
                  <td className="py-3 font-bold uppercase">{log.role}</td>
                  <td className="py-3 text-primary/80">{log.resource}</td>
                  <td className="py-3">
                    {log.outcome === 'DENIED' ? (
                      <span className="inline-flex items-center gap-1 bg-destructive/10 text-destructive px-2 py-0.5 rounded text-[10px] font-bold">
                        <Ban className="w-3 h-3" /> DENIED
                      </span>
                    ) : log.outcome === 'RATE_LIMITED' ? (
                      <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded text-[10px] font-bold">
                        <Zap className="w-3 h-3" /> RATE LIMITED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-green-500/10 text-green-500 px-2 py-0.5 rounded text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3" /> ALLOWED
                      </span>
                    )}
                  </td>
                  <td className="py-3">
                    <span className={`font-bold ${
                      log.status?.startsWith('2') ? 'text-green-500' : 
                      log.status?.startsWith('4') ? 'text-amber-500' : 'text-destructive'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditLog;
