const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const { generateHash, encrypt, decrypt } = require('./cryptoUtils');
const { hashPassword, comparePassword, signToken, verifyToken } = require('./auth');

const app = express();
const db = new Database('cia_simulator.db');

app.use(cors());
app.use(express.json());

// State Management
let serverOnline = true;
let healthStatus = 'Operational'; // 'Operational', 'DDoS', 'Slow Mode', 'Failover'
let rateLimitEnabled = false;
let requestLog = new Map(); // IP -> { count, startTime }
let integrityLedger = []; // Array of { id, from, to, amount, memo, hash }
let auditLogs = [
    { timestamp: new Date().toLocaleTimeString(), role: "system", resource: "KERNEL", outcome: "ALLOWED", status: "200" }
];

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  );
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT,
    hash TEXT,
    user_id INTEGER,
    is_encrypted INTEGER DEFAULT 1
  );
`);

// Helper: Add Audit Log
const addLog = (role, resource, outcome, status) => {
    const log = {
        timestamp: new Date().toLocaleTimeString(),
        role: role.toLowerCase(),
        resource,
        outcome,
        status
    };
    auditLogs = [log, ...auditLogs].slice(0, 100);
    return log;
};

// Middleware: Rate Limiter
app.use((req, res, next) => {
    if (!rateLimitEnabled) return next();

    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    const windowMs = 5000;
    const maxRequests = 3;

    if (!requestLog.has(ip)) {
        requestLog.set(ip, { count: 1, startTime: now });
        return next();
    }

    const data = requestLog.get(ip);
    if (now - data.startTime > windowMs) {
        requestLog.set(ip, { count: 1, startTime: now });
        return next();
    }

    if (data.count >= maxRequests) {
        addLog('guest', req.path, 'RATE_LIMITED', '429');
        return res.status(429).json({ error: 'Too Many Requests (Rate Limit)' });
    }

    data.count++;
    next();
});

// Middleware: Availability (Server Health)
app.use((req, res, next) => {
    if (!serverOnline && !req.path.startsWith('/api/health') && !req.path.startsWith('/api/logs')) {
        addLog('guest', req.path, 'DENIED', '503');
        return res.status(503).json({ error: 'Service Unavailable (Maintenance Mode)' });
    }
    next();
});

// --- Auth Routes ---

app.post('/api/simulator/rate-limit', (req, res) => {
    const { enabled } = req.body;
    rateLimitEnabled = enabled;
    res.json({ enabled: rateLimitEnabled });
});

app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        const hashedPassword = await hashPassword(password);
        const stmt = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
        const info = stmt.run(username, hashedPassword);
        addLog(username, '/auth/register', 'ALLOWED', '201');
        res.json({ id: info.lastInsertRowid, username });
    } catch (err) {
        res.status(400).json({ error: 'Username already exists' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    
    if (!user || !(await comparePassword(password, user.password))) {
        addLog(username || 'anonymous', '/auth/login', 'DENIED', '401');
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken({ id: user.id, username: user.username });
    addLog(username, '/auth/login', 'ALLOWED', '200');
    res.json({ token, user: { id: user.id, username: user.username } });
});

// --- Notes Routes ---

app.post('/api/notes', verifyToken, (req, res) => {
    const { content } = req.body;
    const userId = req.user.id;

    const encryptedContent = encrypt(content);
    const hash = generateHash(content);
    
    const stmt = db.prepare('INSERT INTO notes (content, hash, user_id) VALUES (?, ?, ?)');
    const info = stmt.run(encryptedContent, hash, userId);
    
    addLog(req.user.username, '/api/notes', 'ALLOWED', '200');
    res.json({ id: info.lastInsertRowid, message: 'Note saved securely' });
});

app.get('/api/notes', verifyToken, (req, res) => {
    const userId = req.user.id;
    const notes = db.prepare('SELECT * FROM notes WHERE user_id = ?').all(userId);
    
    const decryptedNotes = notes.map(note => {
        try {
            const decryptedContent = decrypt(note.content);
            return { ...note, content: decryptedContent };
        } catch (err) {
            return { ...note, content: '[CORRUPTED DATA]', error: 'Decryption failed' };
        }
    });

    addLog(req.user.username, '/api/notes', 'ALLOWED', '200');
    res.json(decryptedNotes);
});

// [SIMULATOR] Confidential Data Endpoint
app.get('/api/simulator/confidential', (req, res) => {
    const role = req.headers['x-role'] || 'Guest';
    
    if (role === 'Guest') {
        addLog('guest', '/api/simulator/confidential', 'DENIED', '403');
        return res.status(403).json({ error: 'Access Denied' });
    }

    const data = [
        { id: "EMP-942", resource: "Q4 Payroll Ledger", value: "$452,000.00", owner: "HR_DEPT", status: "RESTRICTED" },
        { id: "PRJ-102", resource: "Project Blue-Sky Budget", value: "$1,250,000.00", owner: "EXEC_OFFICE", status: "INTERNAL" },
        { id: "MSR-441", resource: "Merger Analysis (Draft)", value: "CONFIDENTIAL_DOC", owner: "LEGAL", status: "SENSITIVE" },
        { id: "ACC-552", resource: "Client Portfolio: Acme Corp", value: "$12,400,000.00", owner: "SALES", status: "RESTRICTED" },
        { id: "SYS-001", resource: "Admin Root Credentials", value: "ADMIN_ENC_KEY", owner: "IT_SEC", status: "TOP_SECRET" }
    ];

    addLog(role, '/api/simulator/confidential', 'ALLOWED', '200');
    res.json(data);
});

// [SIMULATOR] Store Integrity Record
app.post('/api/simulator/integrity/store', (req, res) => {
    const { from, to, amount, memo } = req.body;
    const content = `${from}${to}${amount}${memo}`;
    const hash = generateHash(content);
    
    const record = { 
        id: Math.random().toString(36).substring(7).toUpperCase(),
        from, to, amount, memo, hash 
    };
    integrityLedger = [record, ...integrityLedger].slice(0, 10);
    
    addLog('system', '/api/simulator/integrity/store', 'ALLOWED', '201');
    res.status(201).json({ message: 'Record stored on ledger', record, ledger: integrityLedger });
});

// [SIMULATOR] Tamper with a specific Ledger Record
app.post('/api/simulator/integrity/tamper/:id', (req, res) => {
    const { id } = req.params;
    const record = integrityLedger.find(r => r.id === id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    
    record.amount = (parseFloat(record.amount || "0") * 1000).toString(); // Maliciously inflate
    record.memo = "HACKED_" + record.memo;
    
    addLog('attacker', `/api/simulator/integrity/tamper/${id}`, 'DENIED', '500');
    res.json({ message: 'Record corrupted', ledger: integrityLedger });
});

// [SIMULATOR] Delete a specific Ledger Record
app.delete('/api/simulator/integrity/:id', (req, res) => {
    const { id } = req.params;
    integrityLedger = integrityLedger.filter(r => r.id !== id);
    addLog('system', `/api/simulator/integrity/${id}`, 'ALLOWED', '200');
    res.json({ message: 'Record deleted', ledger: integrityLedger });
});

// [SIMULATOR] Integrity Verification (Specific or General)
app.post('/api/simulator/verify-integrity', (req, res) => {
    const { id, from, to, amount, memo, originalHash } = req.body;
    
    let dataToVerify;
    if (id) {
        dataToVerify = integrityLedger.find(r => r.id === id);
    } else {
        dataToVerify = { from, to, amount, memo, hash: originalHash };
    }

    if (!dataToVerify) {
        return res.status(404).json({ error: 'No record found to verify' });
    }

    const content = `${dataToVerify.from}${dataToVerify.to}${dataToVerify.amount}${dataToVerify.memo}`;
    const currentHash = generateHash(content);
    const isValid = currentHash === dataToVerify.hash;
    
    addLog('system', '/api/simulator/verify-integrity', isValid ? 'ALLOWED' : 'DENIED', '200');
    res.json({ isValid, currentHash, storedHash: dataToVerify.hash, id: dataToVerify.id });
});

// [AVAILABILITY] Toggle Server Status
app.post('/api/health/toggle', (req, res) => {
    const { status } = req.body;
    if (status) {
        healthStatus = status;
        serverOnline = (status === 'Operational' || status === 'Failover');
    } else {
        serverOnline = !serverOnline;
        healthStatus = serverOnline ? 'Operational' : 'Maintenance';
    }
    addLog('system', `/api/health/status -> ${healthStatus}`, 'ALLOWED', '200');
    res.json({ online: serverOnline, status: healthStatus });
});

app.get('/api/health', (req, res) => {
    // Simulate network delay based on status
    let delay = 0;
    if (healthStatus === 'DDoS') delay = 2000;
    if (healthStatus === 'Slow Mode') delay = 5000;
    
    setTimeout(() => {
        // We log health checks only if they are interesting (not every ping to keep log clean)
        // Or we can log them if they fail
        if (!serverOnline) {
             addLog('guest', '/api/health', 'DENIED', '503');
        }
        res.json({ status: healthStatus, online: serverOnline });
    }, delay);
});

// [AUDIT] Get Logs
app.get('/api/logs', (req, res) => {
    res.json(auditLogs);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`CIA Triad Backend running on port ${PORT}`);
});

