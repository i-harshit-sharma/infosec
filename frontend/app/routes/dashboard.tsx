import React from 'react';
import { 
    Lock, Fingerprint, Activity, ShieldAlert, Zap, 
    RefreshCw, Server, SquareActivity, Timer, Route, 
    Shield, Wifi, AlertTriangle, Activity as ActivityIcon,
    CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { 
    ComposedChart, Line, XAxis, YAxis, 
    ResponsiveContainer, Area, Tooltip
} from 'recharts';

export default function Dashboard() {
    // --- Confidentiality State ---
    const [role, setRole] = React.useState<'Guest' | 'Analyst' | 'Admin'>('Guest');
    const [confidentialData, setConfidentialData] = React.useState<any>(null);

    // --- Integrity State ---
    const [integrityFields, setIntegrityFields] = React.useState({
        from: "Alice",
        to: "Bob",
        amount: "250",
        memo: "Consulting invoice #42"
    });
    const [hash, setHash] = React.useState("fff3908bfc1b6cd0e59bd78fa609aa9816f47b4c2a657105fd3b6d3525d36bed");
    const [isTampered, setIsTampered] = React.useState(false);
    const [isOnLedger, setIsOnLedger] = React.useState(false);

    // --- Availability State ---
    const [serverStatus, setServerStatus] = React.useState<'Operational' | 'DDoS' | 'Slow Mode' | 'Failover'>('Operational');
    const [rateLimiter, setRateLimiter] = React.useState(false);
    const [latencyData, setLatencyData] = React.useState<any[]>([]);

    const updateStatus = async (status: string) => {
        try {
            const res = await fetch('http://localhost:5000/api/health/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            const data = await res.json();
            setServerStatus(data.status);
        } catch (err) {
            console.error(err);
        }
    };

    // --- Effects & Logic ---

    // Fetch Confidential Data
    React.useEffect(() => {
        const fetchData = async () => {
            setConfidentialData(null);
            try {
                const res = await fetch('http://localhost:5000/api/simulator/confidential', {
                    headers: { 'x-role': role }
                });
                if (res.ok) {
                    const data = await res.json();
                    setConfidentialData(data);
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
    }, [role]);

    React.useEffect(() => {
        const checkHealth = async () => {
            const start = Date.now();
            try {
                const res = await fetch('http://localhost:5000/api/health');
                const data = await res.json();
                const end = Date.now();
                const latency = (end - start) / 1000;
                
                setServerStatus(data.status);
                
                setLatencyData(prev => {
                    const last = prev.length > 0 ? prev[prev.length - 1] : { time: -60 };
                    return [...prev.slice(1), { time: last.time + 1, latency }];
                });
            } catch (err) {
                setLatencyData(prev => {
                    const last = prev.length > 0 ? prev[prev.length - 1] : { time: -60 };
                    return [...prev.slice(1), { time: last.time + 1, latency: 5.0 }]; // Max latency on error
                });
            }
        };

        // Initialize latency data if empty
        if (latencyData.length === 0) {
            const data = Array.from({ length: 60 }, (_, i) => ({
                time: -60 + i,
                latency: 0.1
            }));
            setLatencyData(data);
        }

        const interval = setInterval(checkHealth, 2000);
        return () => clearInterval(interval);
    }, [serverStatus, latencyData.length]);

    const recordLatency = (latencySeconds: number) => {
        setLatencyData(prev => {
            const last = prev.length > 0 ? prev[prev.length - 1] : { time: -60 };
            return [...prev.slice(1), { time: last.time + 1, latency: latencySeconds }];
        });
    };

    const handlePing = async () => {
        const start = Date.now();
        const toastId = toast.loading("Pinging backend...");
        try {
            const res = await fetch('http://localhost:5000/api/health');
            const end = Date.now();
            const latencyMs = end - start;
            
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || `HTTP ${res.status}`);
            }
            
            recordLatency(latencyMs / 1000);
            toast.success(`Ping Response: ${latencyMs}ms`, { id: toastId });
        } catch (err: any) {
            recordLatency(5.0); // Show spike on error
            toast.error(`Ping Failed: ${err.message}`, { id: toastId });
        }
    };

    const handleMitM = () => {
        setIntegrityFields(prev => ({ ...prev, amount: "9999", memo: "PAYMENT_OVERRIDE_X" }));
        setIsTampered(true);
    };

    const handleStoreIntegrity = async () => {
        const toastId = toast.loading("Sending transaction to ledger...");
        try {
            const res = await fetch('http://localhost:5000/api/simulator/integrity/store', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(integrityFields)
            });
            const data = await res.json();
            if (res.ok) {
                setHash(data.hash);
                setIsOnLedger(true);
                toast.success("Transaction Securely Stored on Ledger!", { id: toastId });
            } else {
                throw new Error(data.error);
            }
        } catch (err: any) {
            toast.error(`Ledger Failure: ${err.message}`, { id: toastId });
        }
    };

    const handleVerifyIntegrity = async () => {
        const toastId = toast.loading("Verifying ledger integrity...");
        try {
            // If tampered locally, we send the tampered data to check if backend catches it
            // If not tampered, we ask backend to verify its own stored record
            const payload = isTampered ? { ...integrityFields, originalHash: hash } : {};
            
            const res = await fetch('http://localhost:5000/api/simulator/verify-integrity', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || `HTTP ${res.status}`);
            }

            const data = await res.json();
            
            if (data.isValid) {
                toast.success("Integrity Verified: Ledger data is pristine.", { id: toastId });
            } else {
                toast.error("INTEGRITY BREACH DETECTED!", {
                    id: toastId,
                    description: `Stored: ${data.storedHash.substring(0, 8)}... vs Calculated: ${data.currentHash.substring(0, 8)}...`,
                    duration: 5000
                });
            }
        } catch (err: any) {
            toast.error(`Verification Failed: ${err.message}`, { id: toastId });
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            
            {/* 1. Confidentiality Card */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-primary/10 rounded-2xl">
                        <Lock className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold">Confidentiality</h2>
                        <p className="text-xs text-muted-foreground">Encryption & Access Control</p>
                    </div>
                </div>

                <div className="flex-1 space-y-6">
                    <div className="flex bg-muted p-1 rounded-xl">
                        {(['Guest', 'Analyst', 'Admin'] as const).map((r) => (
                            <button
                                key={r}
                                onClick={() => setRole(r)}
                                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                                    role === r ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {r}
                            </button>
                        ))}
                    </div>

                    <div className="space-y-4">
                        <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">
                            {role === 'Guest' ? "No clearance — request will be denied." : 
                             role === 'Analyst' ? "Standard clearance — partial access." : 
                             "Top secret clearance — full access."}
                        </p>

                        <div className="aspect-video bg-muted/50 rounded-2xl border border-border flex flex-col items-center justify-center p-6 text-center">
                            {!confidentialData && role !== 'Guest' ? (
                                <div className="animate-pulse flex flex-col items-center">
                                    <div className="h-8 w-32 bg-primary/10 rounded mb-2" />
                                    <div className="h-4 w-48 bg-muted rounded" />
                                </div>
                            ) : role === 'Guest' ? (
                                <>
                                    <ShieldAlert className="w-12 h-12 text-destructive opacity-80 mb-3" />
                                    <h3 className="text-destructive font-bold">Access Denied</h3>
                                    <p className="text-[10px] text-muted-foreground font-mono mt-2">
                                        HTTP 403 Forbidden: Access denied. This document is classified as TOP_SECRET.
                                    </p>
                                </>
                            ) : (
                                <div className="w-full text-left">
                                    <div className="bg-destructive/10 p-4 rounded-xl border border-destructive/20 relative overflow-hidden">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-[10px] font-bold text-destructive uppercase tracking-tighter">Backend Data Preview</span>
                                            <span className="text-[8px] font-mono text-destructive/60">SESSION_ID: {Math.random().toString(36).substring(7).toUpperCase()}</span>
                                        </div>
                                        <div className={`font-mono text-sm leading-relaxed break-all ${role === 'Analyst' ? 'redacted' : ''}`}>
                                            {role === 'Analyst' ? (
                                                "██████ █████ ███ ███████ ██████ █████ ███ ███████ ██████ █████ ███ ███████"
                                            ) : (
                                                <>
                                                    The launch codes are <span className="bg-primary/20 px-1 rounded">{confidentialData?.codes}</span>. 
                                                    Target coordinates: <span className="bg-primary/20 px-1 rounded">{confidentialData?.coords}</span>.
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Integrity Card */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-primary/10 rounded-2xl">
                        <Fingerprint className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold">Integrity</h2>
                        <p className="text-xs text-muted-foreground">Hashing & Tamper Detection</p>
                    </div>
                </div>

                <div className="flex-1 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        {Object.entries(integrityFields).map(([key, value]) => (
                            <div key={key} className="space-y-1">
                                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">{key}</label>
                                <input 
                                    type="text" 
                                    value={value}
                                    readOnly={isTampered}
                                    onChange={(e) => setIntegrityFields(prev => ({ ...prev, [key]: e.target.value }))}
                                    className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end">
                        <button 
                            onClick={handleMitM}
                            className="flex items-center gap-1.5 text-[10px] font-bold text-destructive hover:underline"
                        >
                            <Zap className="w-3 h-3" /> Simulate MitM Attack
                        </button>
                    </div>

                    <div className="bg-muted/50 border border-border rounded-2xl p-4 space-y-2 relative">
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest block">SHA-256 Ledger Signature</span>
                            {isOnLedger && (
                                <span className="bg-green-500/10 text-green-500 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase border border-green-500/20">
                                    ON LEDGER
                                </span>
                            )}
                        </div>
                        <div className="font-mono text-[10px] break-all text-primary bg-primary/5 p-2 rounded-lg border border-primary/10 leading-relaxed">
                            {hash}
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                        {!isOnLedger ? (
                            <button 
                                onClick={handleStoreIntegrity}
                                className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95"
                            >
                                Send to Ledger
                            </button>
                        ) : (
                            <button 
                                onClick={handleVerifyIntegrity}
                                className="flex-1 bg-green-600 text-white py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95"
                            >
                                <CheckCircle2 className="w-4 h-4" /> Verify Integrity
                            </button>
                        )}
                        <button 
                            onClick={() => { setIsTampered(false); setIsOnLedger(false); setIntegrityFields({ from: "Alice", to: "Bob", amount: "250", memo: "Consulting invoice #42" }); }}
                            className="p-3 bg-muted hover:bg-border rounded-xl transition-all"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. Availability Card */}
            <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col lg:col-span-1 md:col-span-2">
                <div className="flex items-center gap-4 mb-6">
                    <div className="p-3 bg-primary/10 rounded-2xl">
                        <ActivityIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold">Availability</h2>
                        <p className="text-xs text-muted-foreground">Uptime & Resilience</p>
                    </div>
                </div>

                <div className="flex-1 space-y-6">
                    <div className="flex items-center justify-between p-3 bg-green-500/5 border border-green-500/20 rounded-xl">
                        <div className="flex items-center gap-2">
                            <Server className={`w-4 h-4 ${serverStatus === 'Operational' ? 'text-green-500' : 'text-amber-500'}`} />
                            <span className="text-xs font-bold">Server Status: {serverStatus}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            serverStatus === 'Operational' ? 'bg-green-500 text-white' : 
                            serverStatus === 'Failover' ? 'bg-blue-500 text-white' : 'bg-destructive text-white'
                        }`}>
                            {serverStatus}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <button 
                            onClick={() => updateStatus('DDoS')}
                            className="flex items-center gap-2 p-3 bg-destructive text-white rounded-xl text-[10px] font-bold hover:opacity-90 transition-all"
                        >
                            <SquareActivity className="w-3 h-3" /> Hard DDoS (503)
                        </button>
                        <button 
                            onClick={() => updateStatus('Slow Mode')}
                            className="flex items-center gap-2 p-3 bg-amber-500 text-white rounded-xl text-[10px] font-bold hover:opacity-90 transition-all"
                        >
                            <Timer className="w-3 h-3" /> Slow Mode (5s)
                        </button>
                        <button 
                            onClick={() => updateStatus('Failover')}
                            className="flex items-center gap-2 p-3 bg-blue-600 text-white rounded-xl text-[10px] font-bold hover:opacity-90 transition-all"
                        >
                            <Route className="w-3 h-3" /> Failover to Backup
                        </button>
                        <button 
                            onClick={() => updateStatus('Operational')}
                            className="flex items-center gap-2 p-3 border border-green-500 text-green-500 rounded-xl text-[10px] font-bold hover:bg-green-500/10 transition-all"
                        >
                            <Shield className="w-3 h-3" /> Restore
                        </button>
                    </div>

                    <div className="flex items-center justify-between px-2">
                        <div className="flex items-center gap-2">
                            <div 
                                onClick={async () => {
                                    const nextState = !rateLimiter;
                                    setRateLimiter(nextState);
                                    try {
                                        await fetch('http://localhost:5000/api/simulator/rate-limit', {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ enabled: nextState })
                                        });
                                        toast.info(`Rate Limiter ${nextState ? 'Enabled' : 'Disabled'}`);
                                    } catch (err) {
                                        toast.error("Failed to sync rate limiter state");
                                    }
                                }}
                                className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${rateLimiter ? 'bg-primary' : 'bg-muted'}`}
                            >
                                <div className={`absolute top-1 w-3 h-3 bg-card rounded-full transition-all ${rateLimiter ? 'right-1' : 'left-1'}`} />
                            </div>
                            <div>
                                <span className="text-xs font-bold">Rate Limiter</span>
                                <p className="text-[8px] text-muted-foreground">(3 req / 5s)</p>
                            </div>
                        </div>
                        <Zap className={`w-4 h-4 ${rateLimiter ? 'text-yellow-500 animate-pulse' : 'text-muted'}`} />
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-end">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Real-time Latency (ms)</span>
                            <div className="flex gap-3 text-[9px] font-mono">
                                <span>avg: <span className="text-primary">{(latencyData.reduce((a, b) => a + b.latency, 0) / 60 * 1000).toFixed(0)}ms</span></span>
                                <span>success: <span className="text-green-500">{serverStatus === 'DDoS' ? '12%' : '99.9%'}</span></span>
                            </div>
                        </div>
                        <div className="h-32 w-full min-h-32">
                            <ResponsiveContainer width="100%" height="100%">
                                <ComposedChart data={latencyData}>
                                    <XAxis dataKey="time" hide domain={[-60, 0]} />
                                    <YAxis hide domain={[0, 5]} />
                                    <Tooltip 
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                return (
                                                    <div className="bg-card border border-border px-2 py-1 rounded shadow-xl text-[10px] font-mono">
                                                        {(payload[0].value as number * 1000).toFixed(0)}ms
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                        cursor={{ stroke: 'var(--color-primary)', strokeWidth: 1, strokeDasharray: '3 3' }}
                                    />
                                    <Area type="monotone" dataKey="latency" fill="var(--color-primary)" fillOpacity={0.1} stroke="none" />
                                    <Line 
                                        type="monotone" 
                                        dataKey="latency" 
                                        stroke="var(--color-primary)" 
                                        strokeWidth={2} 
                                        dot={{ r: 1.5, fill: 'var(--color-primary)', strokeWidth: 0 }}
                                        activeDot={{ r: 4, fill: 'var(--color-primary)', stroke: 'var(--color-background)', strokeWidth: 2 }}
                                        isAnimationActive={false} 
                                    />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button 
                            onClick={handlePing}
                            className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                        >
                            <Wifi className="w-4 h-4" /> Ping
                        </button>
                        <button 
                            onClick={async () => {
                                toast.warning("Spam Attack Initiated: Sending 8 rapid requests...");
                                for (let i = 0; i < 8; i++) {
                                    handlePing();
                                    // Small delay to prevent complete overlap but still rapid
                                    await new Promise(r => setTimeout(r, 100));
                                }
                            }}
                            className="px-6 border border-border py-3 rounded-xl text-xs font-bold hover:bg-muted transition-all active:scale-95"
                        >
                            Spam ×8
                        </button>
                    </div>
                </div>
            </div>

        </div>
    );
}

