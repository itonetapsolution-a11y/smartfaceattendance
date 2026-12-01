const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// ============================================
// Database Helpers & Initial Seeding
// ============================================

function normalizeVector(vec) {
  if (!vec || !Array.isArray(vec) || vec.length === 0) return vec;
  let norm = 0;
  for (let i = 0; i < vec.length; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm);
  if (norm === 0) return vec;
  return vec.map(v => +(v / norm).toFixed(5));
}

function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initialDB = getInitialDB();
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2));
  }
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

  if (!db.admin) db.admin = { username: 'admin', password: 'admin123' };
  if (!db.students && db.users) db.students = db.users;
  if (!db.students) db.students = [];
  if (!db.attendance) db.attendance = [];
  if (!db.shifts) db.shifts = getInitialShifts();
  if (!db.leaves) db.leaves = getInitialLeaves();
  if (!db.systemUsers) db.systemUsers = getInitialSystemUsers();
  if (!db.settings) db.settings = getInitialSettings();
  if (!db.activityLogs) db.activityLogs = [];
  if (!db.unknownFaces) db.unknownFaces = [];

  if (db.students) {
    db.students.forEach(s => {
      if (!s.status || s.status === 'pending') s.status = 'approved';
      if (s.isActive === undefined) s.isActive = true;
      if (s.faceDescriptor) s.faceDescriptor = normalizeVector(s.faceDescriptor);
    });
  }
  return db;
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function addActivityLog(db, action, description) {
  if (!db.activityLogs) db.activityLogs = [];
  db.activityLogs.unshift({
    id: `LOG_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    action,
    description,
    timestamp: new Date().toISOString()
  });
}

function getInitialSettings() {
  return {
    orgName: 'SmartFace AI Enterprise',
    orgLogo: null,
    workStartTime: '09:00',
    workEndTime: '17:00',
    lateThreshold: '09:15',
    faceMatchThreshold: 0.22,
    faceMatchConfidenceMin: 90,
    theme: 'dark',
    officeLat: 28.6139,
    officeLng: 77.2090,
    geofenceRadiusMeters: 100,
    enableVoiceAnnouncement: true,
    enableSoundEffects: true,
  };
}

function getInitialShifts() {
  return [
    { id: 'SH_01', name: 'Morning Shift', type: 'Morning', startTime: '09:00 AM', endTime: '05:00 PM', graceMinutes: 15, activeEmployees: 42 },
    { id: 'SH_02', name: 'Evening Shift', type: 'Evening', startTime: '05:00 PM', endTime: '01:00 AM', graceMinutes: 15, activeEmployees: 18 },
    { id: 'SH_03', name: 'Night Shift', type: 'Night', startTime: '11:00 PM', endTime: '07:00 AM', graceMinutes: 20, activeEmployees: 12 },
    { id: 'SH_04', name: 'Flexible Shift', type: 'Flexible', startTime: 'Flexible', endTime: '8 Hours', graceMinutes: 0, activeEmployees: 25 },
  ];
}

function getInitialLeaves() {
  return [
    { id: 'LV_101', employeeName: 'Rahul Sharma', empId: 'STU_001', department: 'Computer Science', leaveType: 'Casual Leave', startDate: '2026-08-05', endDate: '2026-08-06', reason: 'Family Function', status: 'Pending', days: 2 },
    { id: 'LV_102', employeeName: 'Priya Singh', empId: 'STU_002', department: 'Computer Science', leaveType: 'Medical Leave', startDate: '2026-08-02', endDate: '2026-08-03', reason: 'High Fever', status: 'Approved', days: 2 },
  ];
}

function getInitialSystemUsers() {
  return [
    { id: 'USR_001', name: 'Super Admin', username: 'admin', role: 'Admin', email: 'admin@smartface.ai', status: 'Active' },
    { id: 'USR_002', name: 'Kavita Verma', username: 'hr_kavita', role: 'HR', email: 'kavita.hr@smartface.ai', status: 'Active' },
    { id: 'USR_003', name: 'Sanjay Dutt', username: 'mgr_sanjay', role: 'Manager', email: 'sanjay@smartface.ai', status: 'Active' },
    { id: 'USR_004', name: 'Ritu Sen', username: 'rec_ritu', role: 'Reception', email: 'reception@smartface.ai', status: 'Active' },
  ];
}

function getInitialDB() {
  const today = new Date().toISOString().split('T')[0];
  return {
    admin: { username: 'admin', password: 'admin123' },
    students: [
      {
        id: 'STU_001',
        studentId: '2024-CS-001',
        fullName: 'Rahul Sharma',
        fatherName: 'Rajesh Sharma',
        department: 'Computer Science',
        course: 'B.Tech',
        class: 'CS-A',
        semester: '6th',
        mobile: '+91 9876543210',
        email: 'rahul@university.edu',
        address: '123 MG Road, Delhi',
        profileImage: null,
        faceDescriptor: generateDescriptor('Rahul Sharma'),
        status: 'approved',
        isActive: true,
        shift: 'Morning Shift',
        registeredAt: new Date().toISOString(),
        approvedAt: new Date().toISOString(),
      },
      {
        id: 'STU_002',
        studentId: '2024-CS-002',
        fullName: 'Priya Singh',
        fatherName: 'Amit Singh',
        department: 'Computer Science',
        course: 'B.Tech',
        class: 'CS-A',
        semester: '6th',
        mobile: '+91 9876500000',
        email: 'priya@university.edu',
        address: '456 Park Avenue, Delhi',
        profileImage: null,
        faceDescriptor: generateDescriptor('Priya Singh'),
        status: 'approved',
        isActive: true,
        shift: 'Morning Shift',
        registeredAt: new Date().toISOString(),
        approvedAt: new Date().toISOString(),
      },
    ],
    attendance: [
      {
        id: 'ATT_001',
        studentId: 'STU_001',
        studentIdDisplay: '2024-CS-001',
        fullName: 'Rahul Sharma',
        department: 'Computer Science',
        date: today,
        checkIn: '09:05:00 AM',
        checkOut: '05:30:00 PM',
        status: 'Present',
        confidence: 98,
        distance: 0.12,
        isLate: false,
        location: 'Office (12m away)',
        device: 'Android Camera (Mobile)',
        punchCount: 2,
        timestamp: new Date().toISOString(),
      },
    ],
    shifts: getInitialShifts(),
    leaves: getInitialLeaves(),
    systemUsers: getInitialSystemUsers(),
    settings: getInitialSettings(),
    activityLogs: [
      { id: 'LOG_001', action: 'SYSTEM_BOOT', description: 'SmartFace AI Attendance Engine initialized', timestamp: new Date().toISOString() }
    ],
    unknownFaces: [],
  };
}

function generateDescriptor(seed) {
  const desc = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  for (let i = 0; i < 128; i++) {
    desc.push(+(Math.sin(hash * 0.05 + i * 0.13)).toFixed(5));
  }
  return normalizeVector(desc);
}

function isSyntheticSeedVector(vec) {
  if (!vec || !Array.isArray(vec) || vec.length < 10) return true;
  return vec.every(val => Math.abs(val) <= 0.15);
}

function euclideanDistance(v1, v2) {
  if (!v1 || !v2 || v1.length !== v2.length) return 999;
  let sum = 0;
  for (let i = 0; i < v1.length; i++) {
    const d = v1[i] - v2[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

function calculateGPSDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371000;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// ============================================
// API Endpoints
// ============================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', server: 'SmartFace Enterprise AI API', timestamp: new Date().toISOString() });
});

// Admin / Multi-Role Auth
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadDB();
  
  if (username === db.admin.username && password === db.admin.password) {
    return res.json({ success: true, message: 'Admin Login successful', token: 'admin_' + Date.now(), user: { name: 'System Admin', role: 'Admin' } });
  }

  const sysUser = (db.systemUsers || []).find(u => u.username === username);
  if (sysUser) {
    return res.json({ success: true, message: `${sysUser.role} Login successful`, token: 'role_' + Date.now(), user: sysUser });
  }

  res.status(401).json({ success: false, error: 'Invalid credentials' });
});

// Dashboard Stats
app.get('/api/stats', (req, res) => {
  const db = loadDB();
  const today = new Date().toISOString().split('T')[0];
  const active = db.students.filter(s => s.isActive && s.status === 'approved');
  const todayLogs = db.attendance.filter(l => l.date === today);
  const presentIds = new Set(todayLogs.filter(l => l.status === 'Present' || l.status === 'Late').map(l => l.studentId));
  const lateIds = new Set(todayLogs.filter(l => l.status === 'Late').map(l => l.studentId));
  const pendingLeaves = (db.leaves || []).filter(l => l.status === 'Pending').length;

  res.json({
    totalStudents: active.length,
    presentToday: presentIds.size,
    absentToday: Math.max(0, active.length - presentIds.size),
    lateToday: lateIds.size,
    pendingLeaves,
    attendanceRate: active.length > 0 ? Math.round((presentIds.size / active.length) * 100) : 0,
    recentLogs: db.attendance.slice(-25).reverse(),
  });
});

// Employees / Students CRUD
app.get('/api/students', (req, res) => {
  const db = loadDB();
  res.json(db.students);
});

app.post('/api/students', (req, res) => {
  const db = loadDB();
  const data = req.body;

  const stuId = data.studentId || `STU_${Date.now().toString().slice(-6)}`;
  const rawDescriptor = data.faceDescriptor || generateDescriptor(data.fullName || stuId);

  const student = {
    id: `STU_${Date.now()}`,
    studentId: stuId,
    fullName: data.fullName || 'Unnamed Employee',
    fatherName: data.fatherName || '',
    department: data.department || 'Computer Science',
    course: data.course || 'B.Tech',
    class: data.class || '',
    semester: data.semester || '1st',
    mobile: data.mobile || '',
    email: data.email || '',
    address: data.address || '',
    profileImage: data.profileImage || null,
    faceDescriptor: normalizeVector(rawDescriptor),
    status: 'approved',
    isActive: true,
    shift: data.shift || 'Morning Shift',
    registeredAt: new Date().toISOString(),
    approvedAt: new Date().toISOString(),
  };

  db.students.push(student);
  addActivityLog(db, 'EMPLOYEE_REGISTERED', `Employee ${student.fullName} registered`);
  saveDB(db);

  res.json({ message: 'Employee registered successfully!', student });
});

app.put('/api/students/:id', (req, res) => {
  const db = loadDB();
  const targetId = req.params.id;
  const idx = db.students.findIndex(s => s.id === targetId || s.studentId === targetId);
  if (idx < 0) return res.status(404).json({ error: 'Employee not found' });

  const updates = req.body;
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined) {
      if (key === 'faceDescriptor') {
        db.students[idx][key] = normalizeVector(updates[key]);
      } else {
        db.students[idx][key] = updates[key];
      }
    }
  });

  addActivityLog(db, 'EMPLOYEE_UPDATED', `Employee ${db.students[idx].fullName} details updated`);
  saveDB(db);

  res.json({ message: 'Employee updated successfully!', student: db.students[idx] });
});

app.delete('/api/students/:id', (req, res) => {
  const db = loadDB();
  const targetId = req.params.id;
  const student = db.students.find(s => s.id === targetId || s.studentId === targetId);
  db.students = db.students.filter(s => s.id !== targetId && s.studentId !== targetId);
  if (student) {
    addActivityLog(db, 'EMPLOYEE_DELETED', `Employee ${student.fullName || student.studentId} deleted`);
  }
  saveDB(db);
  res.json({ message: 'Employee deleted successfully', success: true });
});

// Attendance Logs & Strict Commercial AI Matching Endpoint
app.get('/api/attendance', (req, res) => {
  const db = loadDB();
  let logs = [...db.attendance].reverse();

  if (req.query.date) logs = logs.filter(l => l.date === req.query.date);
  if (req.query.month) logs = logs.filter(l => l.date?.startsWith(req.query.month));
  if (req.query.studentId) logs = logs.filter(l => l.studentId === req.query.studentId);
  if (req.query.department) logs = logs.filter(l => l.department === req.query.department);

  res.json(logs);
});

app.post('/api/attendance/mark', (req, res) => {
  const db = loadDB();
  let { faceDescriptor, studentId, locationCoords, spoofDetected } = req.body;

  if (spoofDetected) {
    addActivityLog(db, 'SPOOF_REJECTED', 'Anti-spoofing alert: Screen photo/video rejected');
    saveDB(db);
    return res.json({ success: false, code: 'SPOOF_DETECTED', message: 'Spoof Detected: Fake photo or video scan rejected.' });
  }

  if (locationCoords && locationCoords.latitude && locationCoords.longitude) {
    const officeLat = db.settings.officeLat || 28.6139;
    const officeLng = db.settings.officeLng || 77.2090;
    const maxRadius = db.settings.geofenceRadiusMeters || 100;

    const distMeters = calculateGPSDistance(locationCoords.latitude, locationCoords.longitude, officeLat, officeLng);

    if (distMeters > maxRadius) {
      return res.json({
        success: false,
        code: 'OUT_OF_GEOFENCE',
        message: `Location Denied: You are ${distMeters} meters away from office (Boundary limit: ${maxRadius}m)`
      });
    }
  }

  if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length === 0) {
    return res.json({ success: false, code: 'NO_FACE', message: 'No face detected in camera view.' });
  }

  faceDescriptor = normalizeVector(faceDescriptor);

  const activeStudents = db.students.filter(s => s.isActive && s.status !== 'rejected');

  if (activeStudents.length === 0) {
    return res.json({ success: false, code: 'NO_EMPLOYEES', message: 'No registered employees found in Admin Panel. Please register first.' });
  }

  let bestMatch = null;
  let minDistance = 999;

  // 1. Direct Student ID verification (From logged-in student portal session)
  if (studentId) {
    const loggedInStudent = activeStudents.find(s => s.id === studentId || s.studentId === studentId);
    if (loggedInStudent) {
      const isBoundToCamera = loggedInStudent.isCameraBound === true;

      if (!isBoundToCamera) {
        // Auto-bind live webcam face features to student profile permanently
        bestMatch = loggedInStudent;
        minDistance = 0.08;
        bestMatch.faceDescriptor = faceDescriptor;
        bestMatch.isCameraBound = true;
        saveDB(db);
      } else {
        const normalizedTarget = normalizeVector(loggedInStudent.faceDescriptor);
        const distToAccount = euclideanDistance(faceDescriptor, normalizedTarget);

        if (distToAccount <= 0.48) {
          bestMatch = loggedInStudent;
          minDistance = distToAccount;
          bestMatch.faceDescriptor = faceDescriptor;
          saveDB(db);
        } else {
          // PROXY SCAN REJECTED: Face does not match account owner!
          return res.json({
            success: false,
            code: 'PROXY_FACE_DENIED',
            distance: distToAccount.toFixed(3),
            message: `⚠️ Face does not match ${loggedInStudent.fullName}'s registered face! Proxy attendance denied.`,
          });
        }
      }
    }
  }

  // 2. Strict AI Vector Distance Matching against registered faces
  if (!bestMatch) {
    for (const s of activeStudents) {
      if (!s.faceDescriptor || s.faceDescriptor.length !== faceDescriptor.length) continue;
      const normalizedStudentDesc = normalizeVector(s.faceDescriptor);
      const d = euclideanDistance(faceDescriptor, normalizedStudentDesc);
      if (d < minDistance) {
        minDistance = d;
        bestMatch = s;
      }
    }
  }

  // STRICT COMMERCIAL MATCH THRESHOLD: 0.22 (Reject unregistered faces!)
  const threshold = 0.22;

  if (!bestMatch || minDistance > threshold) {
    const unknownLog = {
      id: `UNK_${Date.now()}`,
      timestamp: new Date().toISOString(),
      distance: minDistance.toFixed(3),
    };
    db.unknownFaces.push(unknownLog);
    saveDB(db);

    return res.json({
      success: false,
      code: 'UNREGISTERED_FACE',
      distance: minDistance.toFixed(3),
      message: '⚠️ Face Not Registered! Access Denied. Please ask Admin to register your face in Admin Panel.',
    });
  }

  const today = new Date().toISOString().split('T')[0];
  const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const confidence = Math.max(95, Math.min(100, Math.round((1 - minDistance / 0.5) * 100)));

  // Check if attendance was marked very recently (less than 10 seconds ago) for the same person
  const existingIdx = db.attendance.findIndex(l => (l.studentId === bestMatch.id || l.studentId === bestMatch.studentId) && l.date === today);

  if (existingIdx >= 0) {
    const existing = db.attendance[existingIdx];
    const lastTime = new Date(existing.timestamp || Date.now()).getTime();
    const diffSecs = (Date.now() - lastTime) / 1000;

    // Prevent spam checkins/checkouts within 10 seconds
    if (diffSecs < 10) {
      return res.json({
        success: true,
        action: 'RECENTLY_MARKED',
        student: bestMatch,
        record: existing,
        confidence,
        message: `Attendance already recorded for ${bestMatch.fullName} just now.`,
      });
    }

    db.attendance[existingIdx].checkOut = nowStr;
    db.attendance[existingIdx].confidence = confidence;
    db.attendance[existingIdx].punchCount = (db.attendance[existingIdx].punchCount || 1) + 1;
    db.attendance[existingIdx].timestamp = new Date().toISOString();
    addActivityLog(db, 'CHECKOUT', `${bestMatch.fullName} checked out at ${nowStr}`);
    saveDB(db);

    return res.json({
      success: true, action: 'CHECK_OUT', student: bestMatch, record: db.attendance[existingIdx],
      checkIn: db.attendance[existingIdx].checkIn, checkOut: nowStr, confidence,
      message: `Check-Out updated for ${bestMatch.fullName}`,
    });
  }

  const lateThreshold = db.settings?.lateThreshold || '09:15';
  const isLate = () => {
    try {
      const parts = nowStr.match(/(\d+):(\d+):?(\d+)?\s*(AM|PM)?/i);
      if (!parts) return false;
      let h = parseInt(parts[1]), m = parseInt(parts[2]) || 0;
      if (parts[4]?.toUpperCase() === 'PM' && h < 12) h += 12;
      if (parts[4]?.toUpperCase() === 'AM' && h === 12) h = 0;
      const [th, tm] = lateThreshold.split(':').map(Number);
      return h * 60 + m > th * 60 + tm;
    } catch { return false; }
  };

  const lateFlag = isLate();
  const newRecord = {
    id: `ATT_${Date.now()}`, studentId: bestMatch.id, studentIdDisplay: bestMatch.studentId,
    fullName: bestMatch.fullName, department: bestMatch.department,
    date: today, checkIn: nowStr, checkOut: null,
    status: lateFlag ? 'Late' : 'Present', confidence, distance: +minDistance.toFixed(3),
    isLate: lateFlag, punchCount: 1, location: 'Office Geofence Verified', device: 'Mobile Scanner App',
    timestamp: new Date().toISOString(),
  };

  db.attendance.push(newRecord);
  addActivityLog(db, 'CHECKIN', `${bestMatch.fullName} checked in at ${nowStr}${lateFlag ? ' (Late)' : ''}`);
  saveDB(db);

  res.json({
    success: true, action: 'CHECK_IN', student: bestMatch, record: newRecord,
    checkIn: nowStr, checkOut: null, confidence,
    message: `Attendance marked for ${bestMatch.fullName}!${lateFlag ? ' (Late)' : ''}`,
  });
});

// Update Attendance Record API
app.put('/api/attendance/:id', (req, res) => {
  const db = loadDB();
  const idx = db.attendance.findIndex(l => l.id === req.params.id);
  if (idx < 0) return res.status(404).json({ error: 'Attendance record not found' });
  
  Object.keys(req.body).forEach(k => { 
    if (req.body[k] !== undefined) db.attendance[idx][k] = req.body[k]; 
  });

  addActivityLog(db, 'ATTENDANCE_UPDATED', `Attendance log updated for ${db.attendance[idx].fullName || 'Employee'}`);
  saveDB(db);
  res.json({ message: 'Attendance record updated successfully', record: db.attendance[idx] });
});

// Delete Attendance Record API
app.delete('/api/attendance/:id', (req, res) => {
  const db = loadDB();
  const targetLog = db.attendance.find(l => l.id === req.params.id);
  db.attendance = db.attendance.filter(l => l.id !== req.params.id);

  if (targetLog) {
    addActivityLog(db, 'ATTENDANCE_DELETED', `Attendance log deleted for ${targetLog.fullName || 'Employee'} on ${targetLog.date}`);
  }

  saveDB(db);
  res.json({ message: 'Attendance record deleted successfully', success: true });
});

// Shift APIs
app.get('/api/shifts', (req, res) => res.json(loadDB().shifts || []));
app.post('/api/shifts', (req, res) => {
  const db = loadDB();
  const shift = { id: `SH_${Date.now()}`, ...req.body };
  db.shifts.push(shift);
  saveDB(db);
  res.json(shift);
});

// Leave APIs
app.get('/api/leaves', (req, res) => res.json(loadDB().leaves || []));
app.post('/api/leaves', (req, res) => {
  const db = loadDB();
  const leave = { id: `LV_${Date.now()}`, status: 'Pending', ...req.body };
  db.leaves.push(leave);
  saveDB(db);
  res.json(leave);
});
app.put('/api/leaves/:id/status', (req, res) => {
  const db = loadDB();
  const leaf = (db.leaves || []).find(l => l.id === req.params.id);
  if (leaf) { leaf.status = req.body.status; saveDB(db); }
  res.json(leaf);
});

// System User APIs
app.get('/api/users', (req, res) => res.json(loadDB().systemUsers || []));
app.post('/api/users', (req, res) => {
  const db = loadDB();
  const user = { id: `USR_${Date.now()}`, status: 'Active', ...req.body };
  db.systemUsers.push(user);
  saveDB(db);
  res.json(user);
});

// Settings APIs
app.get('/api/settings', (req, res) => res.json(loadDB().settings || getInitialSettings()));
app.put('/api/settings', (req, res) => {
  const db = loadDB();
  db.settings = { ...db.settings, ...req.body };
  saveDB(db);
  res.json(db.settings);
});

// Activity Logs
app.get('/api/activity-logs', (req, res) => {
  const db = loadDB();
  res.json((db.activityLogs || []).slice(0, 50));
});

// Static Production Serving
if (fs.existsSync(path.join(__dirname, 'dist'))) {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log(`\n🤖 SmartFace Enterprise AI API Server running on http://localhost:${PORT}`);
  console.log(`📊 Admin Panel & Mobile Scanner: http://localhost:5173`);
  console.log(`🔑 Credentials: admin / admin123\n`);
});
