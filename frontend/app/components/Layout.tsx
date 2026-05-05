import React, { useState, useEffect } from 'react';
import { Outlet, useOutletContext } from 'react-router';
import { ShieldCheck, RotateCcw, Moon, Sun, ScrollText } from 'lucide-react';
import AuditLog from './AuditLog';

const Layout = () => {
    const { theme, toggleTheme } = useOutletContext<{ theme: "light" | "dark", toggleTheme: () => void }>();
    const [logs, setLogs] = useState<any[]>([]);

    const fetchLogs = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/logs');
            const data = await res.json();
            if (Array.isArray(data)) {
                setLogs(data);
            } else {
                console.warn("Fetched logs are not an array:", data);
            }
        } catch (err) {
            console.error("Failed to fetch logs", err);
        }
    };

    useEffect(() => {
        fetchLogs();
        const interval = setInterval(fetchLogs, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleReset = () => {
        window.location.reload();
    };

    const refreshLogs = () => {
        fetchLogs();
    };

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col font-sans transition-colors duration-300">
            {/* Header */}
            <header className="border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-50">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary p-2.5 rounded-xl shadow-lg shadow-primary/20">
                            <ShieldCheck className="text-primary-foreground w-7 h-7" />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-bold tracking-tight">CIA Triad Simulator</h1>
                            <p className="text-[10px] md:text-xs font-mono text-muted-foreground uppercase tracking-[0.2em]">
                                Interactive InfoSec Lab Environment
                            </p>
                        </div>
                    </div>

                    <div className="hidden lg:block max-w-md text-center">
                        <p className="text-xs text-muted-foreground leading-relaxed italic">
                            "The CIA Triad forms the core foundation of information security, representing Confidentiality, Integrity, and Availability."
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button 
                            onClick={handleReset}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium hover:bg-muted rounded-xl transition-all active:scale-95"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span className="hidden sm:inline">Reset All</span>
                        </button>
                        <button 
                            onClick={toggleTheme}
                            className="p-2.5 hover:bg-muted rounded-xl transition-all active:scale-90 border border-border"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-indigo-600" />}
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 container mx-auto px-6 py-8">
                <Outlet context={{ theme }} />
            </main>

            {/* Audit Log Panel */}
            <section className="w-full">
                <div className="container mx-auto px-6 mb-8">
                    <div className="h-72 rounded-2xl overflow-hidden border border-border shadow-2xl">
                        <AuditLog logs={logs} onRefresh={refreshLogs} />
                    </div>
                </div>
            </section>

            {/* Footer */}
            {/* <footer className="border-t border-border py-6 bg-card/30">
                <div className="container mx-auto px-6 text-center">
                    <p className="font-mono text-[10px] text-muted-foreground tracking-widest uppercase">
                        LAB_ENV_ACTIVE // ALL_SYSTEMS_MONITORED // SECURITY_LEVEL_4
                    </p>
                </div>
            </footer> */}
        </div>
    );
};

export default Layout;

