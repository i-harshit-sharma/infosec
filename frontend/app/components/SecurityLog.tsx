import React from 'react';
import { Terminal, ShieldAlert, Database, WifiOff } from 'lucide-react';

const SecurityLog = ({ logs }: { logs: any[] }) => {
    const getIcon = (type: string) => {
        switch (type) {
            case 'CONFIDENTIALITY': return <Terminal className="w-3 h-3 text-blue-400" />;
            case 'INTEGRITY': return <ShieldAlert className="w-3 h-3 text-yellow-400" />;
            case 'AVAILABILITY': return <WifiOff className="w-3 h-3 text-red-400" />;
            default: return <Database className="w-3 h-3 text-gray-400" />;
        }
    };

    return (
        <div className="h-full flex flex-col font-mono text-[10px] uppercase">
            <div className="bg-white/5 px-4 py-2 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-green-500" />
                    <span className="font-bold tracking-widest text-xs">Security Events Log</span>
                </div>
                <span className="text-white/30">System v1.0.4-secure</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-black/50">
                {logs.length === 0 ? (
                    <div className="text-white/20 italic">Listening for system events...</div>
                ) : (
                    logs.map(log => (
                        <div key={log.id} className="flex gap-4 border-l border-white/10 pl-3 hover:bg-white/5 py-0.5 transition-colors group">
                            <span className="text-white/30 tabular-nums">[{log.time}]</span>
                            <span className={`font-bold flex items-center gap-1 min-w-[100px] ${
                                log.type === 'CONFIDENTIALITY' ? 'text-blue-400' : 
                                log.type === 'INTEGRITY' ? 'text-yellow-400' : 'text-red-400'
                            }`}>
                                {getIcon(log.type)} {log.type}
                            </span>
                            <span className="text-white/70 group-hover:text-white transition-colors">{log.message}</span>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default SecurityLog;
