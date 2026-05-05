import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Zap, Search, Loader2 } from 'lucide-react';
import axios from 'axios';

const NoteCard = ({ note, addLog }: { note: any, addLog: any }) => {
    const [verifying, setVerifying] = useState(false);
    const [verificationResult, setVerificationResult] = useState<boolean | null>(null);
    const [tampering, setTampering] = useState(false);

    const verifyIntegrity = async () => {
        setVerifying(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`http://localhost:5000/api/notes/${note.id}/verify`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setVerificationResult(res.data.isValid);
            if (!res.data.isValid) {
                addLog('INTEGRITY', `Data Corrupted detected on Note #${note.id}`);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setVerifying(false);
        }
    };

    const simulateTamper = async () => {
        setTampering(true);
        try {
            await axios.post(`http://localhost:5000/api/notes/${note.id}/tamper`, {
                newContent: "System Compromised! Original data overwritten."
            });
            addLog('INTEGRITY', `Rogue process modified Note #${note.id} in database`);
            setVerificationResult(null); 
        } catch (err) {
            console.error(err);
        } finally {
            setTampering(false);
        }
    };

    return (
        <div className={`p-6 rounded-2xl border transition-all duration-500 ${
            verificationResult === false 
            ? 'bg-red-950/20 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.1)]' 
            : verificationResult === true 
            ? 'bg-green-950/10 border-green-500/30'
            : 'bg-white/5 border-white/10'
        }`}>
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                    {verificationResult === false ? (
                        <ShieldAlert className="w-5 h-5 text-red-500 animate-pulse" />
                    ) : (
                        <ShieldCheck className={`w-5 h-5 ${verificationResult === true ? 'text-green-500' : 'text-blue-500/50'}`} />
                    )}
                    <span className="text-xs font-mono text-white/40 uppercase">Secret Note #{note.id}</span>
                </div>
                {verificationResult === false && (
                    <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded uppercase font-bold animate-pulse">Corrupted</span>
                )}
            </div>

            <p className={`font-medium mb-6 transition-colors ${verificationResult === false ? 'text-red-200' : 'text-white/90'}`}>
                {note.content}
            </p>

            <div className="grid grid-cols-2 gap-3">
                <button 
                    onClick={verifyIntegrity}
                    disabled={verifying}
                    className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 py-2 rounded-lg text-xs font-bold transition-all border border-white/5 cursor-pointer"
                >
                    {verifying ? <Loader2 className="w-3 h-3 animate-spin" /> : <Search className="w-3 h-3" />}
                    VERIFY DATA
                </button>
                <button 
                    onClick={simulateTamper}
                    disabled={tampering}
                    className="flex items-center justify-center gap-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 py-2 rounded-lg text-xs font-bold transition-all border border-red-500/20 cursor-pointer"
                >
                    {tampering ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3" />}
                    ATTACK
                </button>
            </div>
            
            {verificationResult !== null && (
                <div className={`mt-4 pt-4 border-t border-white/10 text-[10px] font-mono uppercase space-y-1 ${
                    verificationResult ? 'text-green-400' : 'text-red-400'
                }`}>
                    <div className="flex justify-between">
                        <span>Stored Hash:</span>
                        <span className="truncate w-32 text-right">{note.hash.substring(0, 16)}...</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Result:</span>
                        <span>{verificationResult ? 'Match Confirmed' : 'Integrity Failure'}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NoteCard;
