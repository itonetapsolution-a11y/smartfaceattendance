const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Helper to load database
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const initialDB = {
      users: [
        {
          id: "usr_101",
          employeeId: "EMP-1001",
          fullName: "Rahul Sharma",
          department: "Engineering",
          email: "rahul@company.com",
          role: "Software Engineer",
          faceDescriptor: Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.1) * 0.5),
          createdAt: new Date().toISOString()
        },
        {
          id: "usr_102",
          employeeId: "EMP-1002",
          fullName: "Priya Singh",
          department: "Human Resources",
          email: "priya@company.com",
          role: "HR Manager",
          faceDescriptor: Array.from({ length: 128 }, (_, i) => Math.cos(i * 0.1) * 0.5),
          createdAt: new Date().toISOString()
        }
      ],
      attendance: [
        {
          id: "att_001",
          userId: "usr_101",
          employeeId: "EMP-1001",
          fullName: "Rahul Sharma",
          department: "Engineering",
          date: new Date().toISOString().split('T')[0],
          checkInTime: new Date(Date.now() - 3600000).toLocaleTimeString(),
          status: "Present",
          confidenceScore: "96.4%",
          distance: 0.18,
          timestamp: new Date().toISOString()
        }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

// Helper to save database
function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Euclidean Distance Calculation between two 128D vectors
function calculateEuclideanDistance(vec1, vec2) {
  if (!vec1 || !vec2 || vec1.length !== vec2.length) return 999;
  let sum = 0;
  for (let i = 0; i < vec1.length; i++) {
    const diff = vec1[i] - vec2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

// --- API ENDPOINTS ---

// 1. Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Face Attendance API is running' });
});

// 2. Dashboard Statistics
app.get('/api/stats', (req, res) => {
  const db = loadDB();
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = db.attendance.filter(log => log.date === today);
  const presentUserIds = new Set(todayLogs.map(l => l.userId));

  const totalUsers = db.users.length;
  const presentToday = presentUserIds.size;
  const absentToday = Math.max(0, totalUsers - presentToday);
  const attendanceRate = totalUsers > 0 ? Math.round((presentToday / totalUsers) * 100) : 0;

  res.json({
    totalUsers,
    presentToday,
    absentToday,
    attendanceRate,
    recentLogs: db.attendance.slice(-10).reverse()
  });
});

// 3. Get All Registered Users
app.get('/api/users', (req, res) => {
  const db = loadDB();
  // Exclude raw faceDescriptor from simple list view for speed if needed, but return metadata
  const userList = db.users.map(u => ({
    id: u.id,
    employeeId: u.employeeId,
    fullName: u.fullName,
    department: u.department,
    email: u.email,
    phone: u.phone || '',
    parentPhone: u.parentPhone || '',
    role: u.role,
    createdAt: u.createdAt,
    hasFaceRegistered: Array.isArray(u.faceDescriptor) && u.faceDescriptor.length === 128
  }));
  res.json(userList);
});

// 4. Register New User with Face Descriptor
app.post('/api/users/register', (req, res) => {
  const { employeeId, fullName, department, email, phone, parentPhone, role, faceDescriptor, profileImage } = req.body;

  if (!employeeId || !fullName || !faceDescriptor) {
    return res.status(400).json({ error: 'Missing required fields: employeeId, fullName, faceDescriptor' });
  }

  const db = loadDB();
  const existingUser = db.users.find(u => u.employeeId.toLowerCase() === employeeId.toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: `Employee ID ${employeeId} is already registered.` });
  }

  // Check if face is ALREADY registered under any existing user
  if (Array.isArray(faceDescriptor) && faceDescriptor.length === 128) {
    const MATCH_THRESHOLD = 0.48;
    for (const u of db.users) {
      if (Array.isArray(u.faceDescriptor) && u.faceDescriptor.length === 128) {
        const dist = calculateEuclideanDistance(faceDescriptor, u.faceDescriptor);
        if (dist < MATCH_THRESHOLD) {
          return res.status(400).json({
            error: `Face is ALREADY registered for ${u.fullName} (${u.employeeId})! Duplicate face registration denied.`
          });
        }
      }
    }
  }

  const newUser = {
    id: `usr_${Date.now()}`,
    employeeId,
    fullName,
    department: department || 'General',
    email: email || '',
    phone: phone || '',
    parentPhone: parentPhone || '',
    role: role || 'Employee',
    faceDescriptor: Array.isArray(faceDescriptor) ? faceDescriptor : [],
    profileImage: profileImage || null,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDB(db);

  res.status(201).json({
    message: 'User registered successfully with face data!',
    user: newUser
  });
});

// 5. Delete User
app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const db = loadDB();
  const initialLength = db.users.length;
  db.users = db.users.filter(u => u.id !== id);

  if (db.users.length === initialLength) {
    return res.status(404).json({ error: 'User not found' });
  }

  saveDB(db);
  res.json({ message: 'User deleted successfully' });
});

// 6. Face Verification & Mark Attendance (Mobile App Endpoint)
app.post('/api/attendance/verify-and-mark', (req, res) => {
  const { faceDescriptor } = req.body;

  if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length === 0) {
    return res.status(400).json({
      success: false,
      code: 'NO_FACE_DATA',
      message: 'No face descriptor array provided.'
    });
  }

  const db = loadDB();
  if (db.users.length === 0) {
    return res.status(404).json({
      success: false,
      code: 'NO_REGISTERED_USERS',
      message: 'No registered users exist in the Admin Panel. Registration is required first!'
    });
  }

  // Find user with minimum Euclidean distance
  let bestMatch = null;
  let minDistance = 999;
  const MATCH_THRESHOLD = 0.70; // High-performance face matching threshold


  for (const user of db.users) {
    if (user.faceDescriptor && user.faceDescriptor.length === faceDescriptor.length) {
      const dist = calculateEuclideanDistance(faceDescriptor, user.faceDescriptor);
      if (dist < minDistance) {
        minDistance = dist;
        bestMatch = user;
      }
    }
  }

  // If distance > MATCH_THRESHOLD -> Not matched!
  if (!bestMatch || minDistance > MATCH_THRESHOLD) {
    return res.status(403).json({
      success: false,
      code: 'UNREGISTERED_FACE',
      distance: minDistance.toFixed(3),
      message: 'Attendance DENIED: Face not recognized or User is not registered in the Admin Panel.'
    });
  }

  // Face matched! Check if already marked for today
  const today = new Date().toISOString().split('T')[0];
  const nowStr = new Date().toLocaleTimeString();

  const existingLogIndex = db.attendance.findIndex(
    log => log.userId === bestMatch.id && log.date === today
  );

  const confidenceScore = Math.max(0, Math.min(100, Math.round((1 - minDistance / MATCH_THRESHOLD) * 100))) + '%';

  if (existingLogIndex !== -1) {
    // Already checked in today -> Update record as Check-Out or repeat check-in confirmation
    db.attendance[existingLogIndex].checkOutTime = nowStr;
    db.attendance[existingLogIndex].confidenceScore = confidenceScore;
    db.attendance[existingLogIndex].punchCount = (db.attendance[existingLogIndex].punchCount || 1) + 1;
    saveDB(db);

    return res.json({
      success: true,
      action: 'CHECK_OUT_UPDATED',
      user: bestMatch,
      logRecord: db.attendance[existingLogIndex],
      checkInTime: db.attendance[existingLogIndex].checkInTime,
      checkOutTime: nowStr,
      time: nowStr,
      confidence: confidenceScore,
      distance: minDistance.toFixed(3),
      message: `Updated Check-Out for ${bestMatch.fullName} at ${nowStr}`
    });
  }

  // New Check-in for today
  const newAttendance = {
    id: `att_${Date.now()}`,
    userId: bestMatch.id,
    employeeId: bestMatch.employeeId,
    fullName: bestMatch.fullName,
    department: bestMatch.department,
    date: today,
    checkInTime: nowStr,
    checkOutTime: null,
    status: 'Present',
    confidenceScore: confidenceScore,
    distance: parseFloat(minDistance.toFixed(3)),
    punchCount: 1,
    timestamp: new Date().toISOString()
  };

  db.attendance.push(newAttendance);
  saveDB(db);

  return res.json({
    success: true,
    action: 'CHECK_IN',
    user: bestMatch,
    logRecord: newAttendance,
    checkInTime: nowStr,
    checkOutTime: null,
    time: nowStr,
    confidence: confidenceScore,
    distance: minDistance.toFixed(3),
    message: `Attendance Marked Successfully for ${bestMatch.fullName} (${bestMatch.employeeId})`
  });
});

// 7. Get Attendance Logs Table Data
app.get('/api/attendance/logs', (req, res) => {
  const db = loadDB();
  const { date, search } = req.query;
  let logs = [...db.attendance].reverse();

  if (date) {
    logs = logs.filter(l => l.date === date);
  }
  if (search) {
    const q = search.toLowerCase();
    logs = logs.filter(l =>
      l.fullName.toLowerCase().includes(q) ||
      l.employeeId.toLowerCase().includes(q) ||
      l.department.toLowerCase().includes(q)
    );
  }

  res.json(logs);
});

app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 Face Attendance Backend Server running on http://localhost:${PORT}`);
  console.log(`=================================================`);
});
