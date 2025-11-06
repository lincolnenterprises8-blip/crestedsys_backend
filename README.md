Crested School Management System - Backend
==========================================

This package contains a simple Node.js + Express backend using SQLite (better-sqlite3).
It provides REST endpoints for students, teachers, attendance, exams, and payments,
and serves static files from the `public/` folder if available.

How to run
----------
1. Install Node.js (16+).
2. In this folder run:
   npm install
   npm start

This will create a `data/crestedsys.db` SQLite database file and start the server on port 3000.

API overview (JSON)
-------------------
GET  /api/students
POST /api/students            { reg, name, class, stream, gender, phone }
PUT  /api/students/:reg
DELETE /api/students/:reg

GET  /api/teachers
POST /api/teachers            { id, name, subjects: ["Math","English"] }
DELETE /api/teachers/:id

POST /api/attendance          { date, class, stream, records: { reg: 'present' } }
GET  /api/attendance

GET  /api/exams
POST /api/exams               { id, name, class, subject, marks: [ {reg,mark,grade} ] }
PUT  /api/exams/:id

POST /api/payments            { reg, amount, term }
GET  /api/payments

Notes
-----
- The frontend included in `public/` will attempt to use this API. If the API is not reachable,
  the frontend falls back to localStorage mode (single-user).
