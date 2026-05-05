import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router';
import { Plus, Lock, ShieldAlert, Loader2, RefreshCcw } from 'lucide-react';
import axios from 'axios';
import NoteCard from '../components/NoteCard';

export default function Vault() {
    const { addLog } = useOutletContext<{ addLog: (type: string, message: string) => void }>();
    const [notes, setNotes] = useState<any[]>([]);
    const [newNote, setNewNote] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const fetchNotes = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get('http://localhost:5000/api/notes', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotes(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotes();
    }, []);

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newNote.trim()) return;
        setSaving(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post('http://localhost:5000/api/notes', 
                { content: newNote },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            addLog('CONFIDENTIALITY', 'New secret note encrypted and saved to database');
            setNewNote('');
            fetchNotes();
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex justify-between items-end border-b border-white/10 pb-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tighter mb-2">THE VAULT</h1>
                    <p className="text-white/40">Secure storage for classified information.</p>
                </div>
                <button 
                    onClick={fetchNotes} 
                    className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                    title="Refresh Vault"
                >
                    <RefreshCcw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            <form onSubmit={handleAddNote} className="bg-white/5 p-8 rounded-[2rem] border border-white/10">
                <h3 className="text-xs font-bold text-white/50 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Add Classified Data
                </h3>
                <div className="flex flex-col md:flex-row gap-4">
                    <textarea 
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Enter sensitive data to be encrypted..."
                        className="flex-1 bg-black border border-white/10 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all outline-none min-h-[100px]"
                        required
                    />
                    <button 
                        type="submit"
                        disabled={saving}
                        className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900 text-white px-8 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all self-end md:self-stretch cursor-pointer"
                    >
                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Lock className="w-5 h-5" />}
                        ENCRYPT & SAVE
                    </button>
                </div>
            </form>

            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                </div>
            ) : (
                <div className="grid md:grid-cols-2 gap-6">
                    {notes.length === 0 ? (
                        <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[2rem]">
                            <ShieldAlert className="w-12 h-12 text-white/10 mx-auto mb-4" />
                            <p className="text-white/20">No data found in vault. Start by adding a secure note.</p>
                        </div>
                    ) : (
                        notes.map(note => (
                            <NoteCard 
                                key={note.id} 
                                note={note} 
                                addLog={addLog}
                            />
                        ))
                    )}
                </div>
            )}
        </div>
    );
}
