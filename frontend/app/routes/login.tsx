import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Shield, Lock, User, Loader2 } from 'lucide-react';
import axios from 'axios';

export default function Login() {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
        try {
            const res = await axios.post(`http://localhost:5000${endpoint}`, { username, password });
            if (isLogin) {
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify(res.data.user));
                
                const logs = JSON.parse(localStorage.getItem('security_logs') || '[]');
                const newLog = { id: Date.now(), type: 'CONFIDENTIALITY', message: `User ${username} Login Successful`, time: new Date().toLocaleTimeString() };
                localStorage.setItem('security_logs', JSON.stringify([newLog, ...logs].slice(0, 50)));
                
                navigate('/');
            } else {
                setIsLogin(true);
                setUsername('');
                setPassword('');
                alert('Registration successful! Please login.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-block p-4 bg-blue-600/20 rounded-2xl mb-4 border border-blue-500/20">
                        <Shield className="w-12 h-12 text-blue-500" />
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">CIA Simulator</h1>
                    <p className="text-white/40 mt-2">Access the secure environment</p>
                </div>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-white/50 uppercase tracking-widest ml-1">Username</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <input 
                                    type="text" 
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-white outline-none"
                                    placeholder="Enter username"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-bold text-white/50 uppercase tracking-widest ml-1">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <input 
                                    type="password" 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-white outline-none"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        {error && <div className="text-red-400 text-xs text-center bg-red-400/10 py-2 rounded-lg border border-red-400/20">{error}</div>}

                        <button 
                            type="submit"
                            disabled={loading}
                            className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-blue-500 hover:text-white transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'AUTHENTICATE' : 'CREATE ACCOUNT')}
                        </button>
                    </form>

                    <div className="mt-8 text-center">
                        <button 
                            onClick={() => setIsLogin(!isLogin)}
                            className="text-white/40 hover:text-white text-sm transition-colors cursor-pointer"
                        >
                            {isLogin ? "Don't have an account? Register" : "Already have an account? Login"}
                        </button>
                    </div>
                </div>

                <div className="mt-12 grid grid-cols-3 gap-4">
                    {['Confidentiality', 'Integrity', 'Availability'].map((term) => (
                        <div key={term} className="text-center">
                            <div className="h-1 bg-white/10 rounded-full mb-2 overflow-hidden">
                                <div className="h-full bg-blue-500 w-1/3 animate-pulse" />
                            </div>
                            <span className="text-[10px] uppercase font-bold text-white/30 tracking-tighter">{term}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
