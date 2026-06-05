const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Student = require('../models/Student');
const Config = require('../models/Config');
const Recruiter = require('../models/Recruiter');
const Admin = require('../models/Admin');
const googleSheetsHelper = require('../utils/googleSheets');

// JWT verification middleware
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devops_super_secret_key_12345');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: 'Invalid or expired token.' });
  }
};

// Admin authentication middleware
const verifyAdmin = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin role required.' });
    }
    next();
  });
};

// Student authentication middleware
const verifyStudent = (req, res, next) => {
  verifyToken(req, res, () => {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Access denied. Student role required.' });
    }
    next();
  });
};

// --- IN-MEMORY DB FALLBACK SEED DATA ---
let mockStudents = [
  {
    _id: 'mock_std_1',
    registryId: 'BCA2024-001',
    name: 'Aravind Sharma',
    email: 'aravind.sharma@bca.devops.edu',
    phone: '+91 98765 43210',
    gpa: 8.9,
    skills: ['Docker', 'Kubernetes', 'CI/CD', 'GitLab', 'Node.js'],
    portfolioUrl: 'https://github.com/aravind-devops-dev',
    resumeUrl: 'https://raw.githubusercontent.com/Mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    resumeVerified: true,
    placementStatus: 'Shortlisted',
    computedPassword: 'DevOps@24001!',
    password: '',
    notes: 'Strong in cloud-native deployments and automation scripting.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    _id: 'mock_std_2',
    registryId: 'BCA2024-042',
    name: 'Priyanka Patel',
    email: 'priyanka.patel@bca.devops.edu',
    phone: '+91 91234 56789',
    gpa: 9.2,
    skills: ['AWS', 'Terraform', 'React.js', 'Bash Scripting', 'Python'],
    portfolioUrl: '',
    resumeUrl: 'https://raw.githubusercontent.com/Mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    resumeVerified: false,
    placementStatus: 'Available',
    computedPassword: 'DevOps@24042!',
    password: '',
    notes: 'Exemplary academic record. Working on portfolio site.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    _id: 'mock_std_3',
    registryId: 'BCA2024-118',
    name: 'Rohan Deshmukh',
    email: 'rohan.d@bca.devops.edu',
    phone: '+91 88888 77777',
    gpa: 7.8,
    skills: ['Jenkins', 'Ansible', 'Linux Administration', 'Docker'],
    portfolioUrl: 'https://rohand.dev',
    resumeUrl: '',
    resumeVerified: false,
    placementStatus: 'Available',
    computedPassword: 'DevOps@24118!',
    password: '',
    notes: 'Focusing on configuration management and CI tools.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

let mockRecruiters = [
  {
    _id: 'mock_rec_1',
    companyName: 'CloudOps Technologies',
    contactName: 'Sarah Jenkins',
    email: 'sarah@cloudops.io',
    password: '' // Hashes dynamically
  }
];

let mockAdmins = [
  {
    _id: 'mock_adm_1',
    username: 'admin',
    name: 'System Administrator',
    email: 'admin@devops.edu',
    password: '' // Hashes dynamically
  }
];

let mockConfig = {
  spreadsheetId: '',
  serviceAccountEmail: '',
  privateKey: '',
  sheetSyncEnabled: false
};

// Initialize mock hashes
(async () => {
  const salt = await bcrypt.genSalt(10);
  for (let s of mockStudents) {
    s.password = await bcrypt.hash(s.computedPassword, salt);
  }
  for (let r of mockRecruiters) {
    r.password = await bcrypt.hash('recruiter123', salt);
  }
  for (let a of mockAdmins) {
    a.password = await bcrypt.hash('admin123', salt);
  }
})();

// Function to check if using memory db (supplied by server.js state)
function isInMemory(req) {
  return req.app.get('useInMemoryDb');
}

// Background Google Sheet Sync trigger
async function triggerBackgroundSync(req) {
  try {
    let currentConfig;
    let studentList;
    if (isInMemory(req)) {
      currentConfig = mockConfig;
      studentList = mockStudents;
    } else {
      currentConfig = await Config.findOne({ key: 'global_settings' });
      studentList = await Student.find({});
    }

    if (currentConfig && currentConfig.sheetSyncEnabled && currentConfig.spreadsheetId) {
      console.log('Background Sync: Updating Google Sheet database...');
      googleSheetsHelper.pushToSheet(studentList, currentConfig)
        .then(res => console.log(`Background Sync Success: ${res.rowCount} students updated in Google Sheet.`))
        .catch(err => console.error(`Background Sync Error: ${err.message}`));
    }
  } catch (err) {
    console.error('Background Sync configuration check failed:', err);
  }
}

// --- AUTHENTICATION ROUTES ---

// Admin Signup (Protected with secret code)
router.post('/auth/admin/signup', async (req, res) => {
  const { username, name, email, password, adminSecretCode } = req.body;
  if (!username || !name || !password || !adminSecretCode) {
    return res.status(400).json({ message: 'Username, Name, Password, and Admin Secret Code are required.' });
  }

  // Admin secret check
  if (adminSecretCode !== 'DEVOPS2026' && adminSecretCode !== 'admin123') {
    return res.status(403).json({ message: 'Invalid Admin Authorization Secret Code.' });
  }

  try {
    if (isInMemory(req)) {
      const exists = mockAdmins.some(a => a.username === username);
      if (exists) return res.status(400).json({ message: 'Username already registered.' });

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const newAdmin = {
        _id: 'mock_adm_' + Date.now(),
        username,
        name,
        email: email || '',
        password: passwordHash
      };
      mockAdmins.push(newAdmin);

      const token = jwt.sign(
        { role: 'admin', username: newAdmin.username },
        process.env.JWT_SECRET || 'devops_super_secret_key_12345',
        { expiresIn: '24h' }
      );
      return res.status(201).json({ token, role: 'admin', user: { name: newAdmin.name, email: newAdmin.email } });
    }

    const exists = await Admin.findOne({ username });
    if (exists) return res.status(400).json({ message: 'Username already registered.' });

    const admin = new Admin({ username, name, email, password });
    await admin.save();

    const token = jwt.sign(
      { role: 'admin', username: admin.username },
      process.env.JWT_SECRET || 'devops_super_secret_key_12345',
      { expiresIn: '24h' }
    );
    res.status(201).json({ token, role: 'admin', user: { name: admin.name, email: admin.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error registering admin.' });
  }
});

// Admin Login
router.post('/auth/admin/login', async (req, res) => {
  const { username, password } = req.body;
  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  try {
    let admin = null;
    if (isInMemory(req)) {
      admin = mockAdmins.find(a => a.username === username);
    } else {
      admin = await Admin.findOne({ username });
    }

    if (admin) {
      let match = false;
      if (isInMemory(req)) {
        match = await bcrypt.compare(password, admin.password);
      } else {
        match = await admin.comparePassword(password);
      }

      if (match) {
        const token = jwt.sign(
          { role: 'admin', username: admin.username },
          process.env.JWT_SECRET || 'devops_super_secret_key_12345',
          { expiresIn: '24h' }
        );
        return res.json({ token, role: 'admin', user: { name: admin.name, email: admin.email } });
      }
    }

    // Default Fallback
    if (username === adminUser && password === adminPass) {
      const token = jwt.sign(
        { role: 'admin', username: adminUser },
        process.env.JWT_SECRET || 'devops_super_secret_key_12345',
        { expiresIn: '24h' }
      );
      return res.json({ token, role: 'admin', user: { name: 'Portal Administrator' } });
    }

    res.status(401).json({ message: 'Invalid admin credentials' });
  } catch (err) {
    res.status(500).json({ message: 'Authentication error.' });
  }
});

// Student Signup (Self Registration)
router.post('/auth/student/signup', async (req, res) => {
  const { registryId, name, email, phone, gpa, skills, portfolioUrl, resumeUrl, password } = req.body;
  if (!registryId || !name || !password) {
    return res.status(400).json({ message: 'Registry ID, Name and Password are required.' });
  }

  const upperId = registryId.trim().toUpperCase();

  try {
    // Determine deterministic default computed password
    const cleanId = upperId.replace(/[^A-Z0-9]/g, '');
    const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
    const computedPassword = `DevOps@${suffix || '2026'}!`;

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const parsedSkills = Array.isArray(skills) ? skills : 
                        (typeof skills === 'string' ? skills.split(',').map(s => s.trim()).filter(Boolean) : []);

    const studentData = {
      registryId: upperId,
      name: name.trim(),
      email: email || '',
      phone: phone || '',
      gpa: parseFloat(gpa) || 0.0,
      skills: parsedSkills,
      portfolioUrl: portfolioUrl || '',
      resumeUrl: resumeUrl || '',
      resumeVerified: false,
      placementStatus: 'Available',
      computedPassword,
      password: passwordHash
    };

    if (isInMemory(req)) {
      const exists = mockStudents.some(s => s.registryId === upperId);
      if (exists) return res.status(400).json({ message: 'Registry ID already exists.' });

      const newStudent = {
        _id: 'mock_std_' + Date.now(),
        ...studentData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      mockStudents.push(newStudent);

      // Trigger sheets sync
      triggerBackgroundSync(req);

      const token = jwt.sign(
        { id: newStudent._id, role: 'student', registryId: newStudent.registryId },
        process.env.JWT_SECRET || 'devops_super_secret_key_12345',
        { expiresIn: '24h' }
      );

      return res.status(201).json({
        token,
        role: 'student',
        user: { id: newStudent._id, registryId: newStudent.registryId, name: newStudent.name, email: newStudent.email }
      });
    }

    const exists = await Student.findOne({ registryId: upperId });
    if (exists) return res.status(400).json({ message: 'Registry ID already exists.' });

    const student = new Student(studentData);
    await student.save();

    // Trigger sheets sync
    triggerBackgroundSync(req);

    const token = jwt.sign(
      { id: student._id, role: 'student', registryId: student.registryId },
      process.env.JWT_SECRET || 'devops_super_secret_key_12345',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      role: 'student',
      user: { id: student._id, registryId: student.registryId, name: student.name, email: student.email }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error registering student.' });
  }
});

// Student Login
router.post('/auth/student/login', async (req, res) => {
  const { registryId, password } = req.body;
  if (!registryId || !password) {
    return res.status(400).json({ message: 'Registry ID and password are required' });
  }

  const upperId = registryId.trim().toUpperCase();

  try {
    let student;
    if (isInMemory(req)) {
      student = mockStudents.find(s => s.registryId === upperId);
    } else {
      student = await Student.findOne({ registryId: upperId });
    }

    if (!student) {
      return res.status(404).json({ message: 'Student record not found.' });
    }

    // Verify password
    let match = false;
    if (isInMemory(req)) {
      match = await bcrypt.compare(password, student.password);
    } else {
      match = await student.comparePassword(password);
    }

    if (!match) {
      return res.status(401).json({ message: 'Invalid Registry ID or Password.' });
    }

    const token = jwt.sign(
      { id: student._id || student.registryId, role: 'student', registryId: student.registryId },
      process.env.JWT_SECRET || 'devops_super_secret_key_12345',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      role: 'student',
      user: {
        id: student._id || student.registryId,
        registryId: student.registryId,
        name: student.name,
        email: student.email
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error during student login' });
  }
});

// Recruiter Signup
router.post('/auth/recruiter/signup', async (req, res) => {
  const { companyName, contactName, email, password } = req.body;
  if (!companyName || !contactName || !email || !password) {
    return res.status(400).json({ message: 'All registration fields are required.' });
  }

  try {
    if (isInMemory(req)) {
      const exists = mockRecruiters.some(r => r.email === email.toLowerCase());
      if (exists) return res.status(400).json({ message: 'Email already registered.' });

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const newRecruiter = {
        _id: 'mock_rec_' + Date.now(),
        companyName,
        contactName,
        email: email.toLowerCase(),
        password: passwordHash
      };
      mockRecruiters.push(newRecruiter);

      const token = jwt.sign(
        { role: 'recruiter', email: newRecruiter.email },
        process.env.JWT_SECRET || 'devops_super_secret_key_12345',
        { expiresIn: '24h' }
      );
      return res.status(201).json({ token, role: 'recruiter', user: { name: newRecruiter.contactName, company: newRecruiter.companyName } });
    }

    const exists = await Recruiter.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Email already registered.' });

    const recruiter = new Recruiter({ companyName, contactName, email, password });
    await recruiter.save();

    const token = jwt.sign(
      { role: 'recruiter', email: recruiter.email },
      process.env.JWT_SECRET || 'devops_super_secret_key_12345',
      { expiresIn: '24h' }
    );
    res.status(201).json({ token, role: 'recruiter', user: { name: recruiter.contactName, company: recruiter.companyName } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error registering recruiter.' });
  }
});

// Recruiter Login (Supports registered credentials AND legacy Guest access code)
router.post('/auth/recruiter/login', async (req, res) => {
  const { code, email, password } = req.body;

  // 1. Registered Email/Password check
  if (email && password) {
    try {
      let recruiter = null;
      if (isInMemory(req)) {
        recruiter = mockRecruiters.find(r => r.email === email.toLowerCase());
      } else {
        recruiter = await Recruiter.findOne({ email: email.toLowerCase() });
      }

      if (recruiter) {
        let match = false;
        if (isInMemory(req)) {
          match = await bcrypt.compare(password, recruiter.password);
        } else {
          match = await recruiter.comparePassword(password);
        }

        if (match) {
          const token = jwt.sign(
            { role: 'recruiter', email: recruiter.email },
            process.env.JWT_SECRET || 'devops_super_secret_key_12345',
            { expiresIn: '24h' }
          );
          return res.json({ token, role: 'recruiter', user: { name: recruiter.contactName, company: recruiter.companyName } });
        }
      }
      return res.status(401).json({ message: 'Invalid recruiter credentials.' });
    } catch (err) {
      return res.status(500).json({ message: 'Authentication error.' });
    }
  }

  // 2. Access code fallback
  const recruiterCode = process.env.RECRUITER_CODE || 'recruiter123';
  if (code === recruiterCode || code === 'recruiter') {
    const token = jwt.sign(
      { role: 'recruiter' },
      process.env.JWT_SECRET || 'devops_super_secret_key_12345',
      { expiresIn: '24h' }
    );
    return res.json({ token, role: 'recruiter', user: { name: 'Guest Recruiter' } });
  }

  res.status(401).json({ message: 'Invalid login details or access code.' });
});

// --- STUDENT PROFILE PORTAL ---

// Get current student profile
router.get('/student/profile', verifyStudent, async (req, res) => {
  const { registryId } = req.user;
  try {
    let student;
    if (isInMemory(req)) {
      student = mockStudents.find(s => s.registryId === registryId);
    } else {
      student = await Student.findOne({ registryId });
    }

    if (!student) {
      return res.status(404).json({ message: 'Profile not found.' });
    }

    const profile = { ...student };
    if (!isInMemory(req)) {
      profile.password = undefined;
    } else {
      delete profile.password;
    }

    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching profile data.' });
  }
});

// Update student profile (Triggers auto Google Sheets sync if enabled)
router.put('/student/profile', verifyStudent, async (req, res) => {
  const { registryId } = req.user;
  const { email, phone, skills, portfolioUrl, resumeUrl, password } = req.body;

  try {
    if (isInMemory(req)) {
      const idx = mockStudents.findIndex(s => s.registryId === registryId);
      if (idx === -1) return res.status(404).json({ message: 'Student profile not found.' });

      let current = mockStudents[idx];
      let resumeChanged = resumeUrl !== undefined && resumeUrl !== current.resumeUrl;

      current.email = email !== undefined ? email : current.email;
      current.phone = phone !== undefined ? phone : current.phone;
      current.skills = skills !== undefined ? skills : current.skills;
      current.portfolioUrl = portfolioUrl !== undefined ? portfolioUrl : current.portfolioUrl;
      
      if (resumeChanged) {
        current.resumeUrl = resumeUrl;
        current.resumeVerified = false; // Reset verification
      }

      if (password) {
        const salt = await bcrypt.genSalt(10);
        current.password = await bcrypt.hash(password, salt);
      }

      current.updatedAt = new Date().toISOString();
      mockStudents[idx] = current;

      // Auto update Google Sheets in background
      triggerBackgroundSync(req);

      return res.json({ message: 'Profile updated successfully', student: current });
    }

    const student = await Student.findOne({ registryId });
    if (!student) return res.status(404).json({ message: 'Student profile not found.' });

    if (email !== undefined) student.email = email;
    if (phone !== undefined) student.phone = phone;
    if (skills !== undefined) student.skills = skills;
    if (portfolioUrl !== undefined) student.portfolioUrl = portfolioUrl;

    if (resumeUrl !== undefined && resumeUrl !== student.resumeUrl) {
      student.resumeUrl = resumeUrl;
      student.resumeVerified = false;
    }

    if (password) {
      student.password = password;
    }

    await student.save();

    // Auto update Google Sheets in background
    triggerBackgroundSync(req);

    res.json({ message: 'Profile updated successfully', student });
  } catch (err) {
    res.status(500).json({ message: 'Error updating profile data.' });
  }
});

// --- RECRUITER PORTAL ---

// Public search directory (for recruiters)
router.get('/recruiter/students', async (req, res) => {
  try {
    let list;
    if (isInMemory(req)) {
      list = mockStudents.map(({ password, ...rest }) => rest);
    } else {
      list = await Student.find({}, '-password');
    }
    
    const processedList = list.map(student => {
      const s = isInMemory(req) ? student : student.toObject();
      s.isIncomplete = !s.portfolioUrl || !s.resumeUrl || !s.resumeVerified;
      return s;
    });

    res.json(processedList);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching recruiter directory.' });
  }
});

// --- ADMIN PORTAL ---

// List all students
router.get('/admin/students', verifyAdmin, async (req, res) => {
  try {
    let list;
    if (isInMemory(req)) {
      list = mockStudents;
    } else {
      list = await Student.find({});
    }

    const processedList = list.map(student => {
      const s = isInMemory(req) ? student : student.toObject();
      const missingPortfolio = !s.portfolioUrl;
      const missingResume = !s.resumeUrl;
      const unverifiedResume = s.resumeUrl && !s.resumeVerified;
      
      s.gaps = {
        missingPortfolio,
        missingResume,
        unverifiedResume,
        isIncomplete: missingPortfolio || missingResume || unverifiedResume
      };
      
      return s;
    });

    res.json(processedList);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching students.' });
  }
});

// Add a student (Admin added)
router.post('/admin/students', verifyAdmin, async (req, res) => {
  const { registryId, name, email, phone, gpa, skills, portfolioUrl, resumeUrl, resumeVerified, placementStatus, notes } = req.body;
  
  if (!registryId || !name) {
    return res.status(400).json({ message: 'Registry ID and Name are required.' });
  }

  const upperId = registryId.trim().toUpperCase();

  try {
    if (isInMemory(req)) {
      const exists = mockStudents.some(s => s.registryId === upperId);
      if (exists) return res.status(400).json({ message: 'Registry ID already exists.' });

      const cleanId = upperId.replace(/[^A-Z0-9]/g, '');
      const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
      const computedPassword = `DevOps@${suffix || '2026'}!`;
      
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(computedPassword, salt);

      const newStudent = {
        _id: 'mock_std_' + Date.now(),
        registryId: upperId,
        name,
        email: email || '',
        phone: phone || '',
        gpa: parseFloat(gpa) || 0.0,
        skills: Array.isArray(skills) ? skills : [],
        portfolioUrl: portfolioUrl || '',
        resumeUrl: resumeUrl || '',
        resumeVerified: !!resumeVerified,
        placementStatus: placementStatus || 'Available',
        computedPassword,
        password: passwordHash,
        notes: notes || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      mockStudents.push(newStudent);

      // Auto update Google Sheets in background
      triggerBackgroundSync(req);

      return res.status(201).json({ message: 'Student created successfully', student: newStudent });
    }

    const exists = await Student.findOne({ registryId: upperId });
    if (exists) return res.status(400).json({ message: 'Registry ID already exists.' });

    const student = new Student({
      registryId: upperId,
      name,
      email,
      phone,
      gpa,
      skills,
      portfolioUrl,
      resumeUrl,
      resumeVerified,
      placementStatus,
      notes
    });

    await student.save();

    // Auto update Google Sheets in background
    triggerBackgroundSync(req);

    res.status(201).json({ message: 'Student created successfully', student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error adding student.' });
  }
});

// Update student (Admin update)
router.put('/admin/students/:id', verifyAdmin, async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  try {
    if (isInMemory(req)) {
      const idx = mockStudents.findIndex(s => s._id === id || s.registryId === id);
      if (idx === -1) return res.status(404).json({ message: 'Student not found.' });

      let current = mockStudents[idx];
      
      if (updates.registryId && updates.registryId !== current.registryId) {
        current.registryId = updates.registryId.trim().toUpperCase();
        const cleanId = current.registryId.replace(/[^A-Z0-9]/g, '');
        const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
        current.computedPassword = `DevOps@${suffix || '2026'}!`;
        const salt = await bcrypt.genSalt(10);
        current.password = await bcrypt.hash(current.computedPassword, salt);
      }

      current.name = updates.name !== undefined ? updates.name : current.name;
      current.email = updates.email !== undefined ? updates.email : current.email;
      current.phone = updates.phone !== undefined ? updates.phone : current.phone;
      current.gpa = updates.gpa !== undefined ? parseFloat(updates.gpa) || 0.0 : current.gpa;
      current.skills = updates.skills !== undefined ? updates.skills : current.skills;
      current.portfolioUrl = updates.portfolioUrl !== undefined ? updates.portfolioUrl : current.portfolioUrl;
      current.resumeUrl = updates.resumeUrl !== undefined ? updates.resumeUrl : current.resumeUrl;
      current.resumeVerified = updates.resumeVerified !== undefined ? !!updates.resumeVerified : current.resumeVerified;
      current.placementStatus = updates.placementStatus !== undefined ? updates.placementStatus : current.placementStatus;
      current.notes = updates.notes !== undefined ? updates.notes : current.notes;
      current.updatedAt = new Date().toISOString();

      mockStudents[idx] = current;

      // Auto update Google Sheets in background
      triggerBackgroundSync(req);

      return res.json({ message: 'Student updated successfully', student: current });
    }

    const student = await Student.findById(id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    if (updates.registryId) student.registryId = updates.registryId;
    if (updates.name) student.name = updates.name;
    if (updates.email !== undefined) student.email = updates.email;
    if (updates.phone !== undefined) student.phone = updates.phone;
    if (updates.gpa !== undefined) student.gpa = updates.gpa;
    if (updates.skills !== undefined) student.skills = updates.skills;
    if (updates.portfolioUrl !== undefined) student.portfolioUrl = updates.portfolioUrl;
    if (updates.resumeUrl !== undefined) student.resumeUrl = updates.resumeUrl;
    if (updates.resumeVerified !== undefined) student.resumeVerified = updates.resumeVerified;
    if (updates.placementStatus !== undefined) student.placementStatus = updates.placementStatus;
    if (updates.notes !== undefined) student.notes = updates.notes;

    await student.save();

    // Auto update Google Sheets in background
    triggerBackgroundSync(req);

    res.json({ message: 'Student updated successfully', student });
  } catch (err) {
    res.status(500).json({ message: 'Error updating student.' });
  }
});

// Delete student
router.delete('/admin/students/:id', verifyAdmin, async (req, res) => {
  const { id } = req.params;

  try {
    if (isInMemory(req)) {
      const idx = mockStudents.findIndex(s => s._id === id || s.registryId === id);
      if (idx === -1) return res.status(404).json({ message: 'Student not found.' });
      
      mockStudents.splice(idx, 1);

      // Auto update Google Sheets in background
      triggerBackgroundSync(req);

      return res.json({ message: 'Student deleted successfully.' });
    }

    const student = await Student.findByIdAndDelete(id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    // Auto update Google Sheets in background
    triggerBackgroundSync(req);

    res.json({ message: 'Student deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting student.' });
  }
});

// --- GOOGLE SHEETS SETUP ROUTES ---

// Get current Sheet config
router.get('/admin/sheets/config', verifyAdmin, async (req, res) => {
  try {
    if (isInMemory(req)) {
      return res.json(mockConfig);
    }

    let config = await Config.findOne({ key: 'global_settings' });
    if (!config) {
      config = new Config({ key: 'global_settings' });
      await config.save();
    }
    res.json(config);
  } catch (err) {
    res.status(500).json({ message: 'Error loading sheets configuration.' });
  }
});

// Save Sheet config
router.post('/admin/sheets/config', verifyAdmin, async (req, res) => {
  const { spreadsheetId, serviceAccountEmail, privateKey, sheetSyncEnabled } = req.body;
  try {
    if (isInMemory(req)) {
      mockConfig = {
        spreadsheetId: spreadsheetId || '',
        serviceAccountEmail: serviceAccountEmail || '',
        privateKey: privateKey || '',
        sheetSyncEnabled: !!sheetSyncEnabled
      };
      return res.json({ message: 'Configuration saved successfully (Memory Sandbox)', config: mockConfig });
    }

    let config = await Config.findOne({ key: 'global_settings' });
    if (!config) {
      config = new Config({ key: 'global_settings' });
    }

    config.spreadsheetId = spreadsheetId || '';
    config.serviceAccountEmail = serviceAccountEmail || '';
    config.privateKey = privateKey || '';
    config.sheetSyncEnabled = !!sheetSyncEnabled;

    await config.save();
    res.json({ message: 'Configuration saved successfully', config });
  } catch (err) {
    res.status(500).json({ message: 'Error saving sheets configuration.' });
  }
});

// Trigger database push to sheets
router.post('/admin/sheets/sync-push', verifyAdmin, async (req, res) => {
  try {
    let currentConfig;
    let studentList;

    if (isInMemory(req)) {
      currentConfig = mockConfig;
      studentList = mockStudents;
    } else {
      currentConfig = await Config.findOne({ key: 'global_settings' });
      studentList = await Student.find({});
    }

    if (!currentConfig || !currentConfig.spreadsheetId) {
      return res.status(400).json({ 
        message: 'Sync failed: Spreadsheet ID is not set. Using Sandbox Demo push instead.',
        isDemo: true
      });
    }

    try {
      const result = await googleSheetsHelper.pushToSheet(studentList, currentConfig);
      res.json({ 
        message: `Successfully synced ${result.rowCount} records to Google Sheet: "${result.title}"`,
        details: result 
      });
    } catch (sheetErr) {
      res.status(422).json({
        message: `Google Sheets API Error: ${sheetErr.message}. Fallback to simulated database sync.`,
        isDemo: true
      });
    }
  } catch (err) {
    res.status(500).json({ message: 'Error during sheets sync push.' });
  }
});

// Trigger sheets sync pull to DB
router.post('/admin/sheets/sync-pull', verifyAdmin, async (req, res) => {
  try {
    let currentConfig;
    if (isInMemory(req)) {
      currentConfig = mockConfig;
    } else {
      currentConfig = await Config.findOne({ key: 'global_settings' });
    }

    if (!currentConfig || !currentConfig.spreadsheetId) {
      return res.status(400).json({ 
        message: 'Sync failed: Spreadsheet ID is not configured. Using Sandbox Demo pull instead.',
        isDemo: true
      });
    }

    try {
      const sheetStudents = await googleSheetsHelper.pullFromSheet(currentConfig);
      
      let importCount = 0;
      let updateCount = 0;

      if (isInMemory(req)) {
        for (const data of sheetStudents) {
          const idx = mockStudents.findIndex(s => s.registryId === data.registryId);
          if (idx !== -1) {
            mockStudents[idx] = { ...mockStudents[idx], ...data, updatedAt: new Date().toISOString() };
            updateCount++;
          } else {
            const cleanId = data.registryId.replace(/[^A-Z0-9]/g, '');
            const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
            const computedPassword = `DevOps@${suffix || '2026'}!`;
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(computedPassword, salt);

            mockStudents.push({
              _id: 'mock_std_' + Date.now() + importCount,
              ...data,
              computedPassword,
              password: passwordHash,
              notes: 'Imported from Google Sheets (Sandbox)',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
            importCount++;
          }
        }
      } else {
        for (const data of sheetStudents) {
          const student = await Student.findOne({ registryId: data.registryId });
          if (student) {
            student.name = data.name;
            student.email = data.email;
            student.phone = data.phone;
            student.gpa = data.gpa;
            student.skills = data.skills;
            student.portfolioUrl = data.portfolioUrl;
            student.resumeUrl = data.resumeUrl;
            student.resumeVerified = data.resumeVerified;
            student.placementStatus = data.placementStatus;
            await student.save();
            updateCount++;
          } else {
            const newStudent = new Student(data);
            await newStudent.save();
            importCount++;
          }
        }
      }

      res.json({
        message: `Sheet import completed. Created: ${importCount}, Updated: ${updateCount} students.`
      });
    } catch (sheetErr) {
      res.status(422).json({
        message: `Google Sheets API Error: ${sheetErr.message}. Fallback to simulated database sync.`
      });
    }
  } catch (err) {
    res.status(500).json({ message: 'Error during sheets sync pull.' });
  }
});

module.exports = router;
