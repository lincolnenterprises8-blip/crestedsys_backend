
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Use (or create) data directory
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Open or create SQLite DB
const dbPath = path.join(DATA_DIR, 'crestedsys.db');
const db = new Database(dbPath);

// Initialize tables
db.exec(`
CREATE TABLE IF NOT EXISTS students (
  reg TEXT PRIMARY KEY,
  name TEXT,
  class TEXT,
  stream TEXT,
  gender TEXT,
  phone TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  name TEXT,
  subjects TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT,
  class TEXT,
  stream TEXT,
  records TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  name TEXT,
  class TEXT,
  subject TEXT,
  marks TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reg TEXT,
  amount REAL,
  term TEXT,
  date TEXT DEFAULT (datetime('now'))
);
`);

// Helper: send JSON error
function err(res, msg) { res.status(400).json({error: msg}); }

// Students endpoints
app.get('/api/students', (req,res)=>{
  const rows = db.prepare('SELECT * FROM students ORDER BY created_at DESC').all();
  res.json(rows);
});
app.post('/api/students', (req,res)=>{
  const s = req.body;
  if(!s.reg || !s.name) return err(res, 'reg and name required');
  const stmt = db.prepare('INSERT INTO students (reg,name,class,stream,gender,phone) VALUES (?,?,?,?,?,?)');
  try{
    stmt.run(s.reg, s.name, s.class||'', s.stream||'', s.gender||'', s.phone||'');
    res.json({ok:true});
  }catch(e){
    err(res, e.message);
  }
});
app.put('/api/students/:reg', (req,res)=>{
  const reg = req.params.reg;
  const s = req.body;
  const stmt = db.prepare('UPDATE students SET name=?, class=?, stream=?, gender=?, phone=? WHERE reg=?');
  stmt.run(s.name, s.class||'', s.stream||'', s.gender||'', s.phone||'', reg);
  res.json({ok:true});
});
app.delete('/api/students/:reg', (req,res)=>{
  const reg = req.params.reg;
  db.prepare('DELETE FROM students WHERE reg=?').run(reg);
  res.json({ok:true});
});

// Teachers endpoints
app.get('/api/teachers', (req,res)=>{
  const rows = db.prepare('SELECT * FROM teachers ORDER BY created_at DESC').all();
  res.json(rows);
});
app.post('/api/teachers', (req,res)=>{
  const t = req.body;
  if(!t.id || !t.name) return err(res, 'id and name required');
  db.prepare('INSERT INTO teachers (id,name,subjects) VALUES (?,?,?)').run(t.id, t.name, (t.subjects||[]).join(','));
  res.json({ok:true});
});
app.delete('/api/teachers/:id', (req,res)=>{
  db.prepare('DELETE FROM teachers WHERE id=?').run(req.params.id);
  res.json({ok:true});
});

// Attendance
app.post('/api/attendance', (req,res)=>{
  const a = req.body;
  if(!a.date || !a.class) return err(res, 'date and class required');
  db.prepare('INSERT INTO attendance (date,class,stream,records) VALUES (?,?,?,?)').run(a.date, a.class, a.stream||'', JSON.stringify(a.records||{}));
  res.json({ok:true});
});
app.get('/api/attendance', (req,res)=>{
  const rows = db.prepare('SELECT * FROM attendance ORDER BY created_at DESC').all();
  rows.forEach(r=> r.records = JSON.parse(r.records||'{}'));
  res.json(rows);
});

// Exams & marks
app.get('/api/exams', (req,res)=>{
  const rows = db.prepare('SELECT * FROM exams ORDER BY created_at DESC').all();
  rows.forEach(r=> r.marks = JSON.parse(r.marks||'[]'));
  res.json(rows);
});
app.post('/api/exams', (req,res)=>{
  const e = req.body;
  if(!e.id || !e.name || !e.class) return err(res, 'id, name, class required');
  db.prepare('INSERT INTO exams (id,name,class,subject,marks) VALUES (?,?,?,?,?)').run(e.id, e.name, e.class, e.subject||'', JSON.stringify(e.marks||[]));
  res.json({ok:true});
});
app.put('/api/exams/:id', (req,res)=>{
  const id = req.params.id;
  const e = req.body;
  db.prepare('UPDATE exams SET name=?, class=?, subject=?, marks=? WHERE id=?').run(e.name, e.class, e.subject||'', JSON.stringify(e.marks||[]), id);
  res.json({ok:true});
});

// Payments
app.post('/api/payments', (req,res)=>{
  const p = req.body;
  if(!p.reg || !p.amount) return err(res, 'reg and amount required');
  db.prepare('INSERT INTO payments (reg,amount,term) VALUES (?,?,?)').run(p.reg, p.amount, p.term||'');
  res.json({ok:true});
});
app.get('/api/payments', (req,res)=>{
  const rows = db.prepare('SELECT * FROM payments ORDER BY date DESC').all();
  res.json(rows);
});

// Backup (download DB file)
app.get('/api/backup', (req,res)=>{
  const file = dbPath;
  res.download(file, 'crestedsys.db');
});

// Serve static frontend from /public
const publicDir = path.join(__dirname,'public');
if (fs.existsSync(publicDir)) {
  app.use('/', express.static(publicDir));
}

// Start server
const port = process.env.PORT || 3000;
app.listen(port, ()=>{
  console.log('Server started on port', port);
});
