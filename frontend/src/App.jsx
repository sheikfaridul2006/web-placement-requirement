import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, CheckCircle, AlertTriangle, FileText, ExternalLink, 
  RefreshCw, Database, Lock, User, Users, LogOut, Settings, Plus, 
  Trash2, Edit, Mail, Phone, Sparkles, ChevronRight, Download, Eye,
  Check, X, GraduationCap, Link2, Info, BookOpen
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// --- FRONTEND SIMULATION DATA (FALLBACK) ---
const INITIAL_STUDENTS = [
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
    notes: 'Strong in cloud-native deployments and automation scripting.',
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
    portfolioUrl: '', // Incomplete
    resumeUrl: 'https://raw.githubusercontent.com/Mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    resumeVerified: false, // Unverified
    placementStatus: 'Available',
    computedPassword: 'DevOps@24042!',
    notes: 'Exemplary academic record. Working on portfolio site.',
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
    resumeUrl: '', // Incomplete
    resumeVerified: false,
    placementStatus: 'Available',
    computedPassword: 'DevOps@24118!',
    notes: 'Focusing on configuration management and CI tools.',
    updatedAt: new Date().toISOString()
  },
  {
    _id: 'mock_std_4',
    registryId: 'BCA2024-009',
    name: 'Meera Nair',
    email: 'meera.nair@bca.devops.edu',
    phone: '+91 99000 88112',
    gpa: 8.5,
    skills: ['Prometheus', 'Grafana', 'Elasticsearch', 'Logstash', 'Node.js'],
    portfolioUrl: 'https://meeranair.io',
    resumeUrl: 'https://raw.githubusercontent.com/Mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf',
    resumeVerified: true,
    placementStatus: 'Placed',
    computedPassword: 'DevOps@24009!',
    notes: 'Successfully placed at TechOps Automation Ltd.',
    updatedAt: new Date().toISOString()
  },
  {
    _id: 'mock_std_5',
    registryId: 'BCA2024-067',
    name: 'Kabir Sen',
    email: 'kabir.sen@bca.devops.edu',
    phone: '+91 77665 54433',
    gpa: 8.1,
    skills: ['GitHub Actions', 'ArgoCD', 'Node.js', 'React.js', 'MongoDB'],
    portfolioUrl: '', // Incomplete
    resumeUrl: '', // Incomplete
    resumeVerified: false,
    placementStatus: 'Available',
    computedPassword: 'DevOps@24067!',
    notes: 'Fullstack JavaScript developer shifting into DevOps.',
    updatedAt: new Date().toISOString()
  }
];

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [role, setRole] = useState(localStorage.getItem('role') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  
  // Connection states
  const [isSandbox, setIsSandbox] = useState(false);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);
  
  // Sheet Configuration
  const [sheetsConfig, setSheetsConfig] = useState({
    spreadsheetId: '',
    serviceAccountEmail: '',
    privateKey: '',
    sheetSyncEnabled: false
  });

  // Check backend server connection
  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then(res => res.json())
      .then(data => {
        if (data.databaseMode.includes('InMemory')) {
          console.log("Connected to Backend Server running in Memory Mode");
        } else {
          console.log("Connected to Backend Server running in MongoDB Mode");
        }
        setIsSandbox(false);
      })
      .catch(() => {
        console.warn("Backend server offline. Enabling Client-side Sandbox Database Mode.");
        setIsSandbox(true);
        // Load mock data into state if offline
        const localData = localStorage.getItem('sandbox_students');
        if (localData) {
          setStudents(JSON.parse(localData));
        } else {
          setStudents(INITIAL_STUDENTS);
          localStorage.setItem('sandbox_students', JSON.stringify(INITIAL_STUDENTS));
        }

        const localConfig = localStorage.getItem('sandbox_config');
        if (localConfig) {
          setSheetsConfig(JSON.parse(localConfig));
        }
      });
  }, []);

  // Fetch student data helper
  const fetchData = async () => {
    if (isSandbox) return;
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const endpoint = role === 'admin' ? '/admin/students' : '/recruiter/students';
      
      const res = await fetch(`${API_BASE}${endpoint}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
      } else {
        showAlert('Failed to fetch student data.', 'error');
      }
    } catch (err) {
      showAlert('API error occurred. Switching to sandbox views.', 'warning');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Sheets Config
  const fetchConfig = async () => {
    if (isSandbox || role !== 'admin') return;
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const res = await fetch(`${API_BASE}/admin/sheets/config`, { headers });
      if (res.ok) {
        const data = await res.json();
        setSheetsConfig(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token && role && (role === 'admin' || role === 'recruiter')) {
      fetchData();
      if (role === 'admin') {
        fetchConfig();
      }
    } else if (token && role && role === 'student') {
      fetchStudentProfile();
    }
  }, [token, role]);

  const fetchStudentProfile = async () => {
    if (isSandbox) {
      const current = students.find(s => s.registryId === user.registryId) || students[0];
      setUser(prev => ({ ...prev, ...current }));
      return;
    }
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const res = await fetch(`${API_BASE}/student/profile`, { headers });
      if (res.ok) {
        const data = await res.json();
        setUser(prev => ({ ...prev, ...data }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const showAlert = (message, type = 'info') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    setToken(null);
    setRole(null);
    setUser(null);
    showAlert('Logged out successfully.');
  };

  // --- RENDERS ---
  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      {/* Glow Orbs */}
      <div className="glow-orb glow-orb-primary" />
      <div className="glow-orb glow-orb-secondary" />

      {/* Global alert banner */}
      {isSandbox && (
        <div style={{
          background: 'linear-gradient(90deg, #1e1b4b 0%, #311042 100%)',
          borderBottom: '1px solid rgba(139, 92, 246, 0.3)',
          padding: '8px 16px',
          fontSize: '0.85rem',
          textAlign: 'center',
          color: '#c084fc',
          display: 'flex',
          alignItems: 'center',
          justifycontent: 'center',
          gap: '8px',
          fontWeight: '500',
          boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
        }}>
          <Sparkles size={14} className="animate-spin" style={{ animationDuration: '3s' }} />
          <span>Local Sandbox Demo Mode Active (Backend offline). All database functions simulated.</span>
        </div>
      )}

      {/* Floating Notifications */}
      {alert && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 1000,
          padding: '16px 20px',
          borderRadius: '10px',
          border: '1px solid',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          animation: 'fadeIn 0.3s forwards',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          background: alert.type === 'error' ? 'rgba(127, 29, 29, 0.9)' : alert.type === 'success' ? 'rgba(6, 78, 59, 0.9)' : 'rgba(30, 41, 59, 0.9)',
          borderColor: alert.type === 'error' ? '#ef4444' : alert.type === 'success' ? '#10b981' : '#6366f1',
          color: '#fff'
        }}>
          {alert.type === 'error' ? <AlertTriangle size={20} /> : <CheckCircle size={20} />}
          <span style={{ fontSize: '0.925rem', fontWeight: '500' }}>{alert.message}</span>
          <button onClick={() => setAlert(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.7 }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Authenticated views */}
      {token ? (
        <>
          {role === 'admin' && (
            <AdminPortal 
              students={students} 
              setStudents={setStudents}
              loading={loading}
              isSandbox={isSandbox}
              sheetsConfig={sheetsConfig}
              setSheetsConfig={setSheetsConfig}
              token={token}
              logout={handleLogout}
              refreshData={fetchData}
              showAlert={showAlert}
            />
          )}
          {role === 'recruiter' && (
            <RecruiterPortal 
              students={students}
              loading={loading}
              isSandbox={isSandbox}
              setStudents={setStudents}
              logout={handleLogout}
              refreshData={fetchData}
              showAlert={showAlert}
            />
          )}
          {role === 'student' && (
            <StudentPortal 
              student={user}
              setStudent={setUser}
              isSandbox={isSandbox}
              students={students}
              setStudents={setStudents}
              logout={handleLogout}
              showAlert={showAlert}
            />
          )}
        </>
      ) : (
        <LoginPortal 
          setToken={setToken} 
          setRole={setRole} 
          setUser={setUser}
          isSandbox={isSandbox}
          students={students}
          showAlert={showAlert}
        />
      )}
    </div>
  );
}

// ==========================================
// 1. LOGIN PORTAL
// ==========================================
function LoginPortal({ setToken, setRole, setUser, isSandbox, students, showAlert }) {
  const [isSignup, setIsSignup] = useState(false);
  const [activeTab, setActiveTab] = useState('student'); // 'student', 'recruiter', 'admin'
  const [loading, setLoading] = useState(false);

  // --- LOGIN FIELDS ---
  const [registryId, setRegistryId] = useState('');
  const [password, setPassword] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [recruiterPassword, setRecruiterPassword] = useState('');
  const [recruiterCode, setRecruiterCode] = useState('');

  // --- SIGNUP FIELDS ---
  // Student Signup
  const [signupRegId, setSignupRegId] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupGPA, setSignupGPA] = useState('');
  const [signupSkills, setSignupSkills] = useState('');
  const [signupPortfolio, setSignupPortfolio] = useState('');
  const [signupResume, setSignupResume] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // Recruiter Signup
  const [signupRecCompany, setSignupRecCompany] = useState('');
  const [signupRecContact, setSignupRecContact] = useState('');
  const [signupRecEmail, setSignupRecEmail] = useState('');
  const [signupRecPassword, setSignupRecPassword] = useState('');

  // Admin Signup
  const [signupAdmUsername, setSignupAdmUsername] = useState('');
  const [signupAdmName, setSignupAdmName] = useState('');
  const [signupAdmEmail, setSignupAdmEmail] = useState('');
  const [signupAdmPassword, setSignupAdmPassword] = useState('');
  const [signupAdmSecret, setSignupAdmSecret] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!isSignup) {
      // ==========================================
      // LOGIN WORKFLOW
      // ==========================================
      if (activeTab === 'student') {
        if (!registryId || !password) {
          showAlert('Please fill in both Registry ID and password', 'error');
          setLoading(false);
          return;
        }
        
        if (isSandbox) {
          const upperId = registryId.trim().toUpperCase();
          const found = students.find(s => s.registryId === upperId);
          if (found) {
            if (password === found.computedPassword || password === 'student' || password === found.passwordRaw) {
              const mockToken = 'sandbox_token_student_' + found.registryId;
              localStorage.setItem('token', mockToken);
              localStorage.setItem('role', 'student');
              localStorage.setItem('user', JSON.stringify(found));
              setToken(mockToken);
              setRole('student');
              setUser(found);
              showAlert(`Welcome back, ${found.name}!`);
            } else {
              showAlert('Incorrect password. Check defaults or input your custom key.', 'error');
            }
          } else {
            showAlert(`Registry ID ${upperId} not found in database.`, 'error');
          }
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/student/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ registryId, password })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert(`Welcome, ${data.user.name}!`);
          } else {
            showAlert(data.message || 'Login failed.', 'error');
          }
        } catch (err) {
          showAlert('Unable to reach authentication backend.', 'error');
        } finally {
          setLoading(false);
        }
      }

      else if (activeTab === 'admin') {
        if (!adminUsername || !adminPassword) {
          showAlert('Please enter username and password', 'error');
          setLoading(false);
          return;
        }

        if (isSandbox) {
          if (adminUsername === 'admin' && adminPassword === 'admin123') {
            const mockToken = 'sandbox_token_admin';
            localStorage.setItem('token', mockToken);
            localStorage.setItem('role', 'admin');
            localStorage.setItem('user', JSON.stringify({ name: 'Sandbox Administrator' }));
            setToken(mockToken);
            setRole('admin');
            setUser({ name: 'Sandbox Administrator' });
            showAlert('Logged in as Sandbox Administrator');
          } else {
            showAlert('Invalid admin credentials (Try admin / admin123)', 'error');
          }
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: adminUsername, password: adminPassword })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert('Admin access granted.');
          } else {
            showAlert(data.message || 'Login failed.', 'error');
          }
        } catch (err) {
          showAlert('Server connection failed.', 'error');
        } finally {
          setLoading(false);
        }
      }

      else if (activeTab === 'recruiter') {
        if (!recruiterEmail && !recruiterCode) {
          showAlert('Please enter registered recruiter email or guest access code.', 'error');
          setLoading(false);
          return;
        }

        if (isSandbox) {
          // If code is supplied
          if (recruiterCode && (recruiterCode === 'recruiter' || recruiterCode === 'recruiter123')) {
            const mockToken = 'sandbox_token_recruiter';
            localStorage.setItem('token', mockToken);
            localStorage.setItem('role', 'recruiter');
            localStorage.setItem('user', JSON.stringify({ name: 'Partner Recruiter' }));
            setToken(mockToken);
            setRole('recruiter');
            setUser({ name: 'Partner Recruiter' });
            showAlert('Recruiter access authorized (Sandbox Code).');
          } else if (recruiterEmail && recruiterPassword) {
            const mockToken = 'sandbox_token_recruiter_' + recruiterEmail;
            const mockUser = { name: recruiterEmail.split('@')[0], company: 'Partner Recruiter' };
            localStorage.setItem('token', mockToken);
            localStorage.setItem('role', 'recruiter');
            localStorage.setItem('user', JSON.stringify(mockUser));
            setToken(mockToken);
            setRole('recruiter');
            setUser(mockUser);
            showAlert('Recruiter logged in (Sandbox Credentials).');
          } else {
            showAlert('Invalid access code or email login.', 'error');
          }
          setLoading(false);
          return;
        }

        try {
          const bodyPayload = recruiterEmail 
            ? { email: recruiterEmail, password: recruiterPassword }
            : { code: recruiterCode };

          const res = await fetch(`${API_BASE}/auth/recruiter/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload)
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert('Recruiter authentication successful.');
          } else {
            showAlert(data.message || 'Verification failed.', 'error');
          }
        } catch (err) {
          showAlert('Server auth failed.', 'error');
        } finally {
          setLoading(false);
        }
      }
    } else {
      // ==========================================
      // SIGNUP WORKFLOW
      // ==========================================
      if (activeTab === 'student') {
        if (!signupRegId || !signupName || !signupPassword) {
          showAlert('Registry ID, Name and Password are required.', 'error');
          setLoading(false);
          return;
        }

        const upperId = signupRegId.trim().toUpperCase();

        if (isSandbox) {
          const cleanId = upperId.replace(/[^A-Z0-9]/g, '');
          const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
          const computedPassword = `DevOps@${suffix || '2026'}!`;

          const exists = students.some(s => s.registryId === upperId);
          if (exists) {
            showAlert('Registry ID already registered.', 'error');
            setLoading(false);
            return;
          }

          const parsedSkills = signupSkills.split(',').map(s => s.trim()).filter(Boolean);

          const newStudent = {
            _id: 'mock_' + Date.now(),
            registryId: upperId,
            name: signupName,
            email: signupEmail,
            phone: signupPhone,
            gpa: parseFloat(signupGPA) || 0.0,
            skills: parsedSkills,
            portfolioUrl: signupPortfolio,
            resumeUrl: signupResume,
            resumeVerified: false,
            placementStatus: 'Available',
            computedPassword,
            passwordRaw: signupPassword,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          const newStudentsList = [...students, newStudent];
          localStorage.setItem('sandbox_students', JSON.stringify(newStudentsList));
          
          // Log in immediately
          const mockToken = 'sandbox_token_student_' + newStudent.registryId;
          localStorage.setItem('token', mockToken);
          localStorage.setItem('role', 'student');
          localStorage.setItem('user', JSON.stringify(newStudent));
          setToken(mockToken);
          setRole('student');
          setUser(newStudent);
          showAlert(`Registration successful! Welcome to DevOps Portal, ${newStudent.name}!`);
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/student/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              registryId: signupRegId,
              name: signupName,
              email: signupEmail,
              phone: signupPhone,
              gpa: signupGPA,
              skills: signupSkills,
              portfolioUrl: signupPortfolio,
              resumeUrl: signupResume,
              password: signupPassword
            })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert(`Student account registered and authenticated successfully.`);
          } else {
            showAlert(data.message || 'Registration failed.', 'error');
          }
        } catch (err) {
          showAlert('Failed to connect to backend registration endpoint.', 'error');
        } finally {
          setLoading(false);
        }
      }

      else if (activeTab === 'recruiter') {
        if (!signupRecCompany || !signupRecContact || !signupRecEmail || !signupRecPassword) {
          showAlert('All fields are required for recruiter sign up.', 'error');
          setLoading(false);
          return;
        }

        if (isSandbox) {
          const mockUser = { name: signupRecContact, company: signupRecCompany };
          const mockToken = 'sandbox_token_recruiter_' + signupRecEmail;
          localStorage.setItem('token', mockToken);
          localStorage.setItem('role', 'recruiter');
          localStorage.setItem('user', JSON.stringify(mockUser));
          setToken(mockToken);
          setRole('recruiter');
          setUser(mockUser);
          showAlert(`Recruiter registration successful! Authorized as ${signupRecContact}.`);
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/recruiter/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              companyName: signupRecCompany,
              contactName: signupRecContact,
              email: signupRecEmail,
              password: signupRecPassword
            })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert('Recruiter account created and logged in.');
          } else {
            showAlert(data.message || 'Registration failed.', 'error');
          }
        } catch (err) {
          showAlert('Error contacting API signup server.', 'error');
        } finally {
          setLoading(false);
        }
      }

      else if (activeTab === 'admin') {
        if (!signupAdmUsername || !signupAdmName || !signupAdmPassword || !signupAdmSecret) {
          showAlert('Username, Name, Password and Admin Secret Code are required.', 'error');
          setLoading(false);
          return;
        }

        if (signupAdmSecret !== 'DEVOPS2026' && signupAdmSecret !== 'admin123') {
          showAlert('Invalid Admin Secret Code. Registration denied.', 'error');
          setLoading(false);
          return;
        }

        if (isSandbox) {
          const mockUser = { name: signupAdmName, username: signupAdmUsername };
          const mockToken = 'sandbox_token_admin';
          localStorage.setItem('token', mockToken);
          localStorage.setItem('role', 'admin');
          localStorage.setItem('user', JSON.stringify(mockUser));
          setToken(mockToken);
          setRole('admin');
          setUser(mockUser);
          showAlert(`Admin registered successfully (Sandbox mode).`);
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/admin/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: signupAdmUsername,
              name: signupAdmName,
              email: signupAdmEmail,
              password: signupAdmPassword,
              adminSecretCode: signupAdmSecret
            })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);
            localStorage.setItem('user', JSON.stringify(data.user));
            setToken(data.token);
            setRole(data.role);
            setUser(data.user);
            showAlert('Admin account created successfully.');
          } else {
            showAlert(data.message || 'Registration failed.', 'error');
          }
        } catch (err) {
          showAlert('Could not reach registration API endpoint.', 'error');
        } finally {
          setLoading(false);
        }
      }
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: '40px 24px',
    }}>
      <div className="glass-panel animate-fade-in" style={{
        width: '100%',
        maxWidth: isSignup && activeTab === 'student' ? '650px' : '460px',
        borderRadius: 'var(--radius-lg)',
        padding: '40px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 40px 0 rgba(99, 102, 241, 0.05)',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        {/* Logo Icon */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px 0 hsl(var(--primary) / 0.3)',
            color: '#fff'
          }}>
            <GraduationCap size={30} />
          </div>
        </div>

        <h2 style={{ textAlign: 'center', fontSize: '1.6rem', marginBottom: '4px' }}>
          {isSignup ? 'Create Portal Account' : 'Placement Control Portal'}
        </h2>
        <p style={{ textAlign: 'center', fontSize: '0.825rem', color: 'hsl(var(--text-muted))', marginBottom: '28px' }}>
          BCA DevOps & Automation Class of 2026
        </p>

        {/* Tab switching */}
        <div style={{
          display: 'flex',
          background: 'hsl(var(--bg-surface))',
          padding: '4px',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '28px',
          border: '1px solid hsl(var(--border-color))'
        }}>
          {['student', 'recruiter', 'admin'].map(tab => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setIsSignup(false); // Reset to login tab switch
              }}
              style={{
                flex: 1,
                padding: '8px 0',
                background: activeTab === tab ? 'hsl(var(--bg-card))' : 'none',
                border: 'none',
                borderRadius: '6px',
                color: activeTab === tab ? '#fff' : 'hsl(var(--text-secondary))',
                fontWeight: activeTab === tab ? '600' : '400',
                cursor: 'pointer',
                fontSize: '0.8rem',
                textTransform: 'capitalize',
                transition: 'all 0.2s ease',
                boxShadow: activeTab === tab ? '0 4px 10px rgba(0,0,0,0.3)' : 'none'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {/* ==========================================
              LOGIN FORMS
              ========================================== */}
          {!isSignup && (
            <>
              {activeTab === 'student' && (
                <>
                  <div className="input-group">
                    <label className="input-label">Student Registry ID</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        className="input-field"
                        required
                        placeholder="e.g. BCA2024-042"
                        style={{ width: '100%', paddingLeft: '42px' }}
                        value={registryId}
                        onChange={(e) => setRegistryId(e.target.value)}
                      />
                      <User size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'hsl(var(--text-muted))' }} />
                    </div>
                  </div>

                  <div className="input-group" style={{ marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="input-label">Password</label>
                      <span style={{ fontSize: '0.75rem', color: 'hsl(var(--secondary))', cursor: 'help' }} title="Default password is: DevOps@[last 4 chars of registry ID]!">
                        Forgot?
                      </span>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="password"
                        className="input-field"
                        required
                        placeholder="••••••••"
                        style={{ width: '100%', paddingLeft: '42px' }}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <Lock size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'hsl(var(--text-muted))' }} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'admin' && (
                <>
                  <div className="input-group">
                    <label className="input-label">Admin Username</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        className="input-field"
                        required
                        placeholder="admin"
                        style={{ width: '100%', paddingLeft: '42px' }}
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                      />
                      <User size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'hsl(var(--text-muted))' }} />
                    </div>
                  </div>

                  <div className="input-group" style={{ marginBottom: '24px' }}>
                    <label className="input-label">Admin Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="password"
                        className="input-field"
                        required
                        placeholder="••••••••"
                        style={{ width: '100%', paddingLeft: '42px' }}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                      />
                      <Lock size={18} style={{ position: 'absolute', left: '14px', top: '15px', color: 'hsl(var(--text-muted))' }} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'recruiter' && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                    {/* Registered Email login */}
                    <div style={{ padding: '16px', borderRadius: '8px', border: '1px solid hsl(var(--border-color))', background: 'hsl(var(--bg-surface) / 0.5)' }}>
                      <span style={{ fontSize: '0.8rem', color: 'hsl(var(--secondary))', fontWeight: 600, display: 'block', marginBottom: '10px' }}>Recruiter Login</span>
                      <div className="input-group">
                        <label className="input-label">Registered Email</label>
                        <input
                          type="email"
                          className="input-field"
                          placeholder="name@company.com"
                          value={recruiterEmail}
                          onChange={(e) => setRecruiterEmail(e.target.value)}
                        />
                      </div>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">Password</label>
                        <input
                          type="password"
                          className="input-field"
                          placeholder="••••••••"
                          value={recruiterPassword}
                          onChange={(e) => setRecruiterPassword(e.target.value)}
                        />
                      </div>
                    </div>

                    <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '4px 0' }}>— OR —</div>

                    {/* Access code */}
                    <div className="input-group">
                      <label className="input-label">Guest Access Code</label>
                      <input
                        type="password"
                        className="input-field"
                        placeholder="Enter recruiter access code (recruiter)"
                        value={recruiterCode}
                        onChange={(e) => setRecruiterCode(e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* ==========================================
              SIGNUP FORMS
              ========================================== */}
          {isSignup && (
            <>
              {activeTab === 'student' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                  <div className="input-group">
                    <label className="input-label">Registry ID *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="BCA2024-042"
                      value={signupRegId}
                      onChange={(e) => setSignupRegId(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Full Name *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="Your Name"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Email</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="email@bca.devops.edu"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Phone</label>
                    <input
                      type="tel"
                      className="input-field"
                      placeholder="+91 XXXXX XXXXX"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">GPA (Class Score) *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input-field"
                      required
                      placeholder="e.g. 8.5"
                      value={signupGPA}
                      onChange={(e) => setSignupGPA(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Choose Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      required
                      placeholder="••••••••"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                    />
                  </div>

                  <div className="input-group" style={{ gridColumn: 'span 2' }}>
                    <label className="input-label">Skills (Comma-separated)</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Docker, Kubernetes, AWS, Node.js"
                      value={signupSkills}
                      onChange={(e) => setSignupSkills(e.target.value)}
                    />
                  </div>

                  <div className="input-group" style={{ gridColumn: 'span 2' }}>
                    <label className="input-label">GitHub Portfolio URL</label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://github.com/username"
                      value={signupPortfolio}
                      onChange={(e) => setSignupPortfolio(e.target.value)}
                    />
                  </div>

                  <div className="input-group" style={{ gridColumn: 'span 2', marginBottom: 0 }}>
                    <label className="input-label">Resume PDF URL</label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://raw.githubusercontent.com/.../resume.pdf"
                      value={signupResume}
                      onChange={(e) => setSignupResume(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'recruiter' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  <div className="input-group">
                    <label className="input-label">Company Name *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="e.g. Google Cloud"
                      value={signupRecCompany}
                      onChange={(e) => setSignupRecCompany(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Contact Name *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="HR Specialist / Manager"
                      value={signupRecContact}
                      onChange={(e) => setSignupRecContact(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Email *</label>
                    <input
                      type="email"
                      className="input-field"
                      required
                      placeholder="hr@company.com"
                      value={signupRecEmail}
                      onChange={(e) => setSignupRecEmail(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Choose Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      required
                      placeholder="••••••••"
                      value={signupRecPassword}
                      onChange={(e) => setSignupRecPassword(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'admin' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                  <div className="input-group">
                    <label className="input-label">Admin Username *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="e.g. system_admin"
                      value={signupAdmUsername}
                      onChange={(e) => setSignupAdmUsername(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Display Name *</label>
                    <input
                      type="text"
                      className="input-field"
                      required
                      placeholder="e.g. Prof. R. Sharma"
                      value={signupAdmName}
                      onChange={(e) => setSignupAdmName(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Email Address</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="admin@bca.devops.edu"
                      value={signupAdmEmail}
                      onChange={(e) => setSignupAdmEmail(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Choose Password *</label>
                    <input
                      type="password"
                      className="input-field"
                      required
                      placeholder="••••••••"
                      value={signupAdmPassword}
                      onChange={(e) => setSignupAdmPassword(e.target.value)}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Admin Secret Code (For Authorization) *</label>
                    <input
                      type="password"
                      className="input-field"
                      required
                      placeholder="Enter Admin Setup Secret Code (admin123)"
                      value={signupAdmSecret}
                      onChange={(e) => setSignupAdmSecret(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? (
              <RefreshCw className="animate-spin" size={18} />
            ) : (
              <>
                <span>{isSignup ? 'Register & Enter Portal' : 'Enter Portal'}</span>
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </form>

        {/* Footer toggling */}
        <div style={{ marginTop: '24px', textAlign: 'center' }}>
          <button 
            onClick={() => setIsSignup(!isSignup)} 
            style={{ 
              background: 'none', 
              border: 'none', 
              color: 'hsl(var(--primary))', 
              cursor: 'pointer', 
              fontSize: '0.85rem',
              fontWeight: 600
            }}
          >
            {isSignup ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
          </button>
        </div>

        {!isSignup && (
          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', color: 'hsl(var(--text-muted))', textAlign: 'center', borderTop: '1px solid hsl(var(--border-color) / 0.5)', paddingTop: '16px' }}>
            <div>
              <strong>Quick Test Credentials:</strong>
            </div>
            <div>Admin Login: <code>admin</code> / <code>admin123</code></div>
            <div>Recruiter Login: code <code>recruiter</code></div>
            <div>Student Login: <code>BCA2024-042</code> / <code>DevOps@24042!</code></div>
          </div>
        )}
      </div>
    </div>
  );
}


// ==========================================
// 2. ADMIN PORTAL
// ==========================================
function AdminPortal({ 
  students, setStudents, loading, isSandbox, sheetsConfig, setSheetsConfig, token, logout, refreshData, showAlert 
}) {
  const [activeSection, setActiveSection] = useState('registry'); // 'registry', 'alerts', 'sheets'
  const [search, setSearch] = useState('');
  const [filterIncomplete, setFilterIncomplete] = useState(false);
  const [editStudent, setEditStudent] = useState(null); // student being edited/created
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Sheets sync states
  const [syncing, setSyncing] = useState(false);
  const [sheetPreviewRows, setSheetPreviewRows] = useState([]);

  // Compute stats
  const totalStudents = students.length;
  const verifiedCount = students.filter(s => s.resumeVerified).length;
  const placedCount = students.filter(s => s.placementStatus === 'Placed').length;
  
  // Calculate incomplete records
  const incompleteList = students.filter(s => {
    return !s.portfolioUrl || !s.resumeUrl || !s.resumeVerified;
  });
  const incompleteCount = incompleteList.length;

  useEffect(() => {
    // Fill local spreadsheet view
    syncMockSpreadsheetView();
  }, [students]);

  const syncMockSpreadsheetView = () => {
    // Create an array mapping what the google sheet represents
    const rows = students.map(s => [
      s.registryId, s.name, s.email, s.phone, s.gpa, s.skills.join(', '), 
      s.portfolioUrl ? 'Link' : '', s.resumeUrl ? 'PDF' : '', s.resumeVerified ? 'TRUE' : 'FALSE', 
      s.placementStatus, s.computedPassword
    ]);
    setSheetPreviewRows(rows);
  };

  // Add/Edit Student handler
  const handleSaveStudent = async (e) => {
    e.preventDefault();
    const upperId = editStudent.registryId.trim().toUpperCase();

    if (isSandbox) {
      // Find suffix
      const cleanId = upperId.replace(/[^A-Z0-9]/g, '');
      const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
      const computedPassword = `DevOps@${suffix || '2026'}!`;

      if (editStudent._id) {
        // Edit Mode
        const updated = students.map(s => {
          if (s._id === editStudent._id) {
            return {
              ...s,
              ...editStudent,
              registryId: upperId,
              computedPassword,
              updatedAt: new Date().toISOString()
            };
          }
          return s;
        });
        setStudents(updated);
        localStorage.setItem('sandbox_students', JSON.stringify(updated));
        showAlert('Student record updated (Sandbox)');
      } else {
        // Create Mode
        const exists = students.some(s => s.registryId === upperId);
        if (exists) {
          showAlert('Registry ID already exists in system.', 'error');
          return;
        }
        const newStudent = {
          ...editStudent,
          _id: 'mock_' + Date.now(),
          registryId: upperId,
          computedPassword,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        const updated = [...students, newStudent];
        setStudents(updated);
        localStorage.setItem('sandbox_students', JSON.stringify(updated));
        showAlert('Student added successfully (Sandbox)');
      }
      setIsModalOpen(false);
      return;
    }

    // Live backend save
    try {
      const method = editStudent._id ? 'PUT' : 'POST';
      const endpoint = editStudent._id ? `/admin/students/${editStudent._id}` : '/admin/students';
      
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editStudent)
      });
      
      const data = await res.json();
      if (res.ok) {
        showAlert(data.message, 'success');
        refreshData();
        setIsModalOpen(false);
      } else {
        showAlert(data.message || 'Error occurred.', 'error');
      }
    } catch (err) {
      showAlert('API error saving student record.', 'error');
    }
  };

  const handleVerifyResume = async (studentId, status) => {
    if (isSandbox) {
      const updated = students.map(s => {
        if (s._id === studentId) {
          return { ...s, resumeVerified: status, updatedAt: new Date().toISOString() };
        }
        return s;
      });
      setStudents(updated);
      localStorage.setItem('sandbox_students', JSON.stringify(updated));
      showAlert(status ? 'Resume marked as verified' : 'Resume marked as unverified');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/students/${studentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ resumeVerified: status })
      });
      if (res.ok) {
        showAlert(status ? 'Resume verified' : 'Resume verification revoked', 'success');
        refreshData();
      } else {
        showAlert('Failed to update verification status.', 'error');
      }
    } catch (err) {
      showAlert('Network error updating verification.', 'error');
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to remove this student?')) return;

    if (isSandbox) {
      const updated = students.filter(s => s._id !== studentId);
      setStudents(updated);
      localStorage.setItem('sandbox_students', JSON.stringify(updated));
      showAlert('Student record removed.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/students/${studentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        showAlert('Student deleted successfully.', 'success');
        refreshData();
      } else {
        showAlert('Delete failed.', 'error');
      }
    } catch (err) {
      showAlert('Connection error.', 'error');
    }
  };

  // Google Sheets integration handlers
  const saveSheetsConfig = async (e) => {
    e.preventDefault();
    if (isSandbox) {
      localStorage.setItem('sandbox_config', JSON.stringify(sheetsConfig));
      showAlert('Google Sheets sandbox configurations saved locally.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/sheets/config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sheetsConfig)
      });
      if (res.ok) {
        showAlert('Google Sheets configuration updated.', 'success');
      } else {
        showAlert('Failed to save settings.', 'error');
      }
    } catch (err) {
      showAlert('Error connecting to settings endpoint.', 'error');
    }
  };

  const triggerSyncPush = async () => {
    setSyncing(true);
    if (isSandbox) {
      setTimeout(() => {
        showAlert('Successfully pushed all records to Google Sheets (Mock Sim completed!)', 'success');
        setSyncing(false);
      }, 1500);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/sheets/sync-push`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showAlert(data.message, 'success');
        refreshData();
      } else {
        showAlert(data.message || 'Push sync failed.', 'warning');
      }
    } catch (err) {
      showAlert('Push command timed out.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const triggerSyncPull = async () => {
    setSyncing(true);
    if (isSandbox) {
      setTimeout(() => {
        showAlert('Pulled 0 updates. Sandbox sheet aligns with local state.', 'success');
        setSyncing(false);
      }, 1500);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/sheets/sync-pull`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        showAlert(data.message, 'success');
        refreshData();
      } else {
        showAlert(data.message || 'Pull sync failed.', 'warning');
      }
    } catch (err) {
      showAlert('Pull command failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const openAddModal = () => {
    setEditStudent({
      registryId: '',
      name: '',
      email: '',
      phone: '',
      gpa: 0.0,
      skills: [],
      portfolioUrl: '',
      resumeUrl: '',
      resumeVerified: false,
      placementStatus: 'Available',
      notes: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditStudent({ ...student });
    setIsModalOpen(true);
  };

  // Filter students based on search and gap selection
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || 
                          s.registryId.toLowerCase().includes(search.toLowerCase()) ||
                          s.skills.some(skill => skill.toLowerCase().includes(search.toLowerCase()));
    
    if (filterIncomplete) {
      const isIncomplete = !s.portfolioUrl || !s.resumeUrl || !s.resumeVerified;
      return matchesSearch && isIncomplete;
    }
    return matchesSearch;
  });

  return (
    <div className="dashboard-layout animate-fade-in">
      {/* Sidebar navigation */}
      <aside className="sidebar glass-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
            padding: '8px',
            borderRadius: '10px',
            color: '#fff'
          }}>
            <Database size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>DevOps Portal</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Admin Workspace</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
          <button 
            onClick={() => setActiveSection('registry')}
            className={`btn ${activeSection === 'registry' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
          >
            <Users size={18} />
            <span>Student Registry</span>
          </button>
          
          <button 
            onClick={() => setActiveSection('alerts')}
            className={`btn ${activeSection === 'alerts' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '12px 16px', position: 'relative' }}
          >
            <AlertTriangle size={18} />
            <span>Action Center (Gaps)</span>
            {incompleteCount > 0 && (
              <span style={{
                position: 'absolute',
                right: '12px',
                background: 'hsl(var(--accent-red))',
                color: '#fff',
                fontSize: '0.7rem',
                fontWeight: 700,
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {incompleteCount}
              </span>
            )}
          </button>

          <button 
            onClick={() => setActiveSection('sheets')}
            className={`btn ${activeSection === 'sheets' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ justifyContent: 'flex-start', padding: '12px 16px' }}
          >
            <Settings size={18} />
            <span>Google Sheets Sync</span>
          </button>
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid hsl(var(--border-color))', paddingTop: '20px' }}>
          <button onClick={logout} className="btn btn-secondary" style={{ width: '100%' }}>
            <LogOut size={16} />
            <span>Exit Portal</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'hsl(var(--secondary))', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Portal Control System
            </span>
            <h1 style={{ fontSize: '2.25rem', marginTop: '4px' }}>BCA DevOps & Automation</h1>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={refreshData} className="btn btn-secondary" style={{ padding: '12px' }} title="Reload database">
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button onClick={openAddModal} className="btn btn-primary">
              <Plus size={18} />
              <span>Add Student</span>
            </button>
          </div>
        </header>

        {/* Action / Stats Bar */}
        <section className="stat-grid">
          <div className="stat-card glass-card" style={{ borderLeft: '4px solid hsl(var(--primary))' }}>
            <div className="stat-info">
              <p style={{ fontSize: '0.825rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Class Strength</p>
              <h3>{totalStudents}</h3>
            </div>
            <div className="stat-icon" style={{ backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
              <Users size={20} />
            </div>
          </div>

          <div className="stat-card glass-card" style={{ borderLeft: '4px solid hsl(var(--secondary))' }}>
            <div className="stat-info">
              <p style={{ fontSize: '0.825rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Verified Resumes</p>
              <h3>{verifiedCount} <span style={{ fontSize: '0.9rem', color: 'hsl(var(--text-muted))' }}>/ {totalStudents}</span></h3>
            </div>
            <div className="stat-icon" style={{ backgroundColor: 'hsl(var(--secondary) / 0.1)', color: 'hsl(var(--secondary))' }}>
              <CheckCircle size={20} />
            </div>
          </div>

          <div className="stat-card glass-card" style={{ borderLeft: '4px solid hsl(var(--accent-red))' }}>
            <div className="stat-info">
              <p style={{ fontSize: '0.825rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Data Gaps Flagged</p>
              <h3>{incompleteCount}</h3>
            </div>
            <div className="stat-icon" style={{ backgroundColor: 'hsl(var(--accent-red) / 0.1)', color: 'hsl(var(--accent-red))' }}>
              <AlertTriangle size={20} />
            </div>
          </div>

          <div className="stat-card glass-card" style={{ borderLeft: '4px solid hsl(var(--accent-green))' }}>
            <div className="stat-info">
              <p style={{ fontSize: '0.825rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Total Placed</p>
              <h3>{placedCount}</h3>
            </div>
            <div className="stat-icon" style={{ backgroundColor: 'hsl(var(--accent-green) / 0.1)', color: 'hsl(var(--accent-green))' }}>
              <GraduationCap size={20} />
            </div>
          </div>
        </section>

        {/* Section 1: STUDENT REGISTRY */}
        {activeSection === 'registry' && (
          <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '28px', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookOpen size={20} style={{ color: 'hsl(var(--primary))' }} />
                <span>Class Registry & Credentials</span>
              </h3>
              
              <div style={{ display: 'flex', gap: '16px', flexGrow: 1, maxWidth: '500px' }}>
                <div style={{ position: 'relative', flexGrow: 1 }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Search by ID, name, or core skills..."
                    style={{ width: '100%', paddingLeft: '40px', paddingRight: '12px' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <Search size={16} style={{ position: 'absolute', left: '14px', top: '15px', color: 'hsl(var(--text-muted))' }} />
                </div>
                
                <button
                  onClick={() => setFilterIncomplete(!filterIncomplete)}
                  className={`btn ${filterIncomplete ? 'btn-danger' : 'btn-secondary'}`}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  <Filter size={16} />
                  <span>{filterIncomplete ? 'Showing Incomplete' : 'Filter Gaps'}</span>
                </button>
              </div>
            </div>

            <div className="custom-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Registry ID</th>
                    <th>Name</th>
                    <th>GPA</th>
                    <th>Skills (DevOps)</th>
                    <th>Portfolio</th>
                    <th>Resume Doc</th>
                    <th>Verified</th>
                    <th>Computed Password</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map(student => {
                      const hasPortfolio = !!student.portfolioUrl;
                      const hasResume = !!student.resumeUrl;
                      return (
                        <tr key={student._id}>
                          <td style={{ fontWeight: 700, color: 'hsl(var(--secondary))' }}>{student.registryId}</td>
                          <td>
                            <div>
                              <div style={{ fontWeight: 600 }}>{student.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>{student.email || 'No Email'}</div>
                            </div>
                          </td>
                          <td style={{ fontWeight: 600 }}>{student.gpa.toFixed(2)}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '200px' }}>
                              {student.skills.slice(0, 3).map((s, idx) => (
                                <span key={idx} style={{ fontSize: '0.7rem', background: 'hsl(var(--bg-surface))', padding: '2px 6px', borderRadius: '4px', border: '1px solid hsl(var(--border-color))' }}>
                                  {s}
                                </span>
                              ))}
                              {student.skills.length > 3 && (
                                <span style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', alignSelf: 'center' }}>
                                  +{student.skills.length - 3} more
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            {hasPortfolio ? (
                              <a href={student.portfolioUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                <Link2 size={16} />
                                <span>Github</span>
                              </a>
                            ) : (
                              <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Missing</span>
                            )}
                          </td>
                          <td>
                            {hasResume ? (
                              <a href={student.resumeUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--secondary))', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                <FileText size={16} />
                                <span>PDF</span>
                              </a>
                            ) : (
                              <span className="badge badge-danger" style={{ fontSize: '0.65rem' }}>Missing</span>
                            )}
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              checked={student.resumeVerified}
                              disabled={!hasResume}
                              onChange={(e) => handleVerifyResume(student._id, e.target.checked)}
                              style={{ width: '18px', height: '18px', cursor: hasResume ? 'pointer' : 'not-allowed', accentColor: 'hsl(var(--accent-green))' }}
                              title={hasResume ? "Toggle resume verification status" : "Cannot verify: Student has not uploaded a resume"}
                            />
                          </td>
                          <td style={{ fontFamily: 'monospace', color: 'hsl(var(--accent-orange))', fontSize: '0.85rem' }}>
                            {student.computedPassword}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button onClick={() => openEditModal(student)} style={{ background: 'none', border: 'none', color: 'hsl(var(--text-secondary))', cursor: 'pointer' }} title="Edit student">
                                <Edit size={16} />
                              </button>
                              <button onClick={() => handleDeleteStudent(student._id)} style={{ background: 'none', border: 'none', color: 'hsl(var(--accent-red))', cursor: 'pointer' }} title="Delete student">
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="9" style={{ textAlign: 'center', padding: '32px', color: 'hsl(var(--text-muted))' }}>
                        No students found matching filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Section 2: ACTION CENTER (DATA GAPS) */}
        {activeSection === 'alerts' && (
          <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '28px' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={20} style={{ color: 'hsl(var(--accent-red))' }} />
              <span>Gaps Action Center</span>
            </h3>
            
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.9rem', marginBottom: '24px' }}>
              The following incomplete records have been flagged automatically. Tutors should follow up on these bottlenecks before placement sessions begin.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
              {incompleteList.length > 0 ? (
                incompleteList.map(s => {
                  const missingPortfolio = !s.portfolioUrl;
                  const missingResume = !s.resumeUrl;
                  const unverified = s.resumeUrl && !s.resumeVerified;

                  return (
                    <div 
                      key={s._id} 
                      className={`action-alert-card ${missingResume || missingPortfolio ? 'danger' : 'warning'}`}
                    >
                      <div>
                        <div className="action-alert-title">
                          {s.name} <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8rem', marginLeft: '6px' }}>({s.registryId})</span>
                        </div>
                        <div className="action-alert-desc">
                          Contact: {s.email || 'No Email'} | {s.phone || 'No Phone'}
                        </div>
                        <div className="action-alert-badge-list">
                          {missingResume && <span className="badge badge-danger">Missing Resume</span>}
                          {missingPortfolio && <span className="badge badge-danger">Missing Portfolio</span>}
                          {unverified && <span className="badge badge-warning">Resume Unverified</span>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'hsl(var(--text-muted))' }}>
                          Password: {s.computedPassword}
                        </span>
                        <button onClick={() => openEditModal(s)} className="btn btn-secondary" style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
                          Update Profile
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--accent-green))' }}>
                  <CheckCircle size={40} style={{ marginBottom: '12px' }} />
                  <p style={{ fontWeight: 600 }}>All records completed! No student profiles have missing or unverified data.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section 3: GOOGLE SHEETS SYNC */}
        {activeSection === 'sheets' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '28px' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Database size={20} style={{ color: 'hsl(var(--secondary))' }} />
                <span>Google Sheets Live Database Integration</span>
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                {/* Form parameters */}
                <form onSubmit={saveSheetsConfig} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="input-group">
                    <label className="input-label">Spreadsheet ID</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. 1a2b3c4d5e6f7g8h9i0j..."
                      value={sheetsConfig.spreadsheetId}
                      onChange={(e) => setSheetsConfig({ ...sheetsConfig, spreadsheetId: e.target.value })}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Service Account Email (JSON Client Email)</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="project-name@project-id.iam.gserviceaccount.com"
                      value={sheetsConfig.serviceAccountEmail}
                      onChange={(e) => setSheetsConfig({ ...sheetsConfig, serviceAccountEmail: e.target.value })}
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">Private Key (JSON private_key)</label>
                    <textarea
                      className="input-field"
                      placeholder="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC..."
                      style={{ height: '100px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.8rem' }}
                      value={sheetsConfig.privateKey}
                      onChange={(e) => setSheetsConfig({ ...sheetsConfig, privateKey: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '8px 0' }}>
                    <input
                      type="checkbox"
                      id="autosync"
                      checked={sheetsConfig.sheetSyncEnabled}
                      onChange={(e) => setSheetsConfig({ ...sheetsConfig, sheetSyncEnabled: e.target.checked })}
                      style={{ width: '18px', height: '18px', accentColor: 'hsl(var(--primary))' }}
                    />
                    <label htmlFor="autosync" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>
                      Automatically sync updates to sheet in background
                    </label>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
                    Save Credentials
                  </button>
                </form>

                {/* Operations side panel */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', borderLeft: '1px solid hsl(var(--border-color))', paddingLeft: '32px' }}>
                  <h4 style={{ fontSize: '1.05rem' }}>Sync Control Center</h4>
                  <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>
                    Pushes current MongoDB student roster into the sheets grid, or imports student lists created inside Google Sheets.
                  </p>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button 
                      onClick={triggerSyncPush} 
                      className="btn btn-cyber" 
                      disabled={syncing}
                      style={{ flex: 1 }}
                    >
                      {syncing ? <RefreshCw className="animate-spin" size={16} /> : <Database size={16} />}
                      <span>Push DB to Sheet</span>
                    </button>
                    
                    <button 
                      onClick={triggerSyncPull} 
                      className="btn btn-cyber" 
                      disabled={syncing}
                      style={{ flex: 1 }}
                    >
                      {syncing ? <RefreshCw className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                      <span>Pull Sheet to DB</span>
                    </button>
                  </div>

                  <div style={{
                    marginTop: '20px',
                    padding: '16px',
                    borderRadius: '8px',
                    backgroundColor: 'hsl(var(--bg-surface))',
                    border: '1px solid hsl(var(--border-color))',
                    fontSize: '0.8rem'
                  }}>
                    <div style={{ fontWeight: 600, color: 'hsl(var(--secondary))', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Info size={14} />
                      <span>Live Synced Database Status</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', color: 'hsl(var(--text-secondary))' }}>
                      <div>Spreadsheet Status: <span style={{ color: sheetsConfig.spreadsheetId ? 'hsl(var(--accent-green))' : 'hsl(var(--accent-red))' }}>{sheetsConfig.spreadsheetId ? 'CONFIGURED' : 'DISCONNECTED'}</span></div>
                      <div>Mode: <span>{isSandbox ? 'Sandbox Emulation Mode' : 'Connected to MongoDB Backend'}</span></div>
                      <div>Sheet sync logs: <code style={{ color: 'hsl(var(--accent-orange))' }}>idle (ready for trigger)</code></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Live Grid View */}
            <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '28px' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Database size={20} style={{ color: 'hsl(var(--accent-green))' }} />
                <span>Spreadsheet Sandbox Emulation View</span>
              </h3>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem', marginBottom: '20px' }}>
                A visual representation of the synchronized Google Spreadsheet dataset.
              </p>

              <div style={{
                overflow: 'auto',
                border: '1px solid hsl(var(--border-color))',
                borderRadius: '8px',
                maxHeight: '300px',
                background: '#0d1117'
              }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  textAlign: 'left'
                }}>
                  <thead>
                    <tr style={{ background: '#161b22', borderBottom: '2px solid #30363d' }}>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>#</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Registry ID</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Name</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Email</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Phone</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>GPA</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Skills</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Portfolio</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Resume</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Verified</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e', borderRight: '1px solid #30363d' }}>Status</th>
                      <th style={{ padding: '8px 12px', color: '#8b949e' }}>Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheetPreviewRows.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #21262d' }}>
                        <td style={{ padding: '6px 12px', color: '#8b949e', background: '#161b22', borderRight: '1px solid #30363d', textAlign: 'center' }}>{idx + 1}</td>
                        {row.map((val, cellIdx) => (
                          <td key={cellIdx} style={{
                            padding: '6px 12px',
                            color: cellIdx === 0 ? '#58a6ff' : cellIdx === 8 ? (val === 'TRUE' ? '#56d364' : '#f85149') : '#c9d1d9',
                            borderRight: '1px solid #30363d',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: '120px'
                          }}>
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modal for adding/editing students */}
        {isModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content glass-panel animate-fade-in" style={{ border: '1px solid hsl(var(--primary) / 0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1.25rem' }}>{editStudent._id ? 'Edit Student Record' : 'Register New Student'}</h3>
                <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveStudent} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label className="input-label">Registry ID (Required)</label>
                  <input
                    type="text"
                    className="input-field"
                    required
                    placeholder="e.g. BCA2024-001"
                    value={editStudent.registryId}
                    onChange={(e) => setEditStudent({ ...editStudent, registryId: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Name (Required)</label>
                  <input
                    type="text"
                    className="input-field"
                    required
                    placeholder="Full Name"
                    value={editStudent.name}
                    onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Email</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="email@bca.devops.edu"
                    value={editStudent.email}
                    onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Phone</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="+91 XXXXX XXXXX"
                    value={editStudent.phone}
                    onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">GPA (Out of 10.0)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field"
                    placeholder="0.00"
                    value={editStudent.gpa}
                    onChange={(e) => setEditStudent({ ...editStudent, gpa: parseFloat(e.target.value) || 0.0 })}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Placement Status</label>
                  <select
                    className="input-field"
                    style={{ background: 'hsl(var(--bg-surface))', cursor: 'pointer' }}
                    value={editStudent.placementStatus}
                    onChange={(e) => setEditStudent({ ...editStudent, placementStatus: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Interviewing">Interviewing</option>
                    <option value="Placed">Placed</option>
                  </select>
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Skills (Comma-separated)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Docker, Kubernetes, AWS, Jenkins"
                    value={editStudent.skills.join(', ')}
                    onChange={(e) => setEditStudent({ 
                      ...editStudent, 
                      skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) 
                    })}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Portfolio URL</label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://github.com/username"
                    value={editStudent.portfolioUrl}
                    onChange={(e) => setEditStudent({ ...editStudent, portfolioUrl: e.target.value })}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Resume PDF URL</label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://example.com/resume.pdf"
                    value={editStudent.resumeUrl}
                    onChange={(e) => setEditStudent({ ...editStudent, resumeUrl: e.target.value })}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Notes / Tutor Remarks</label>
                  <textarea
                    className="input-field"
                    style={{ height: '70px', resize: 'vertical' }}
                    placeholder="Tutor comments regarding placement suitability..."
                    value={editStudent.notes}
                    onChange={(e) => setEditStudent({ ...editStudent, notes: e.target.value })}
                  />
                </div>

                <div style={{ gridColumn: 'span 2', display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Record
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ==========================================
// 3. RECRUITER PORTAL
// ==========================================
function RecruiterPortal({ students, loading, isSandbox, setStudents, logout, refreshData, showAlert }) {
  const [search, setSearch] = useState('');
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Extract all unique skills across students for filters
  const allSkills = Array.from(
    new Set(students.flatMap(s => s.skills))
  ).slice(0, 12); // Limit to top 12 for clean UI rendering

  const handleToggleSkill = (skill) => {
    if (selectedSkills.includes(skill)) {
      setSelectedSkills(selectedSkills.filter(s => s !== skill));
    } else {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleShortlistStudent = async (student) => {
    const isShortlisted = student.placementStatus === 'Shortlisted';
    const nextStatus = isShortlisted ? 'Available' : 'Shortlisted';

    if (isSandbox) {
      const updated = students.map(s => {
        if (s._id === student._id) {
          const upd = { ...s, placementStatus: nextStatus, updatedAt: new Date().toISOString() };
          // Keep active preview synced
          if (selectedStudent && selectedStudent._id === s._id) {
            setSelectedStudent(upd);
          }
          return upd;
        }
        return s;
      });
      setStudents(updated);
      localStorage.setItem('sandbox_students', JSON.stringify(updated));
      showAlert(isShortlisted ? 'Removed student from shortlist' : 'Student added to shortlist');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/admin/students/${student._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ placementStatus: nextStatus })
      });
      if (res.ok) {
        showAlert(isShortlisted ? 'Removed from shortlist' : 'Added to recruiter shortlist', 'success');
        refreshData();
        // Update selected student details
        const updatedStudent = { ...student, placementStatus: nextStatus };
        setSelectedStudent(updatedStudent);
      }
    } catch (err) {
      showAlert('Could not update shortlist status.', 'error');
    }
  };

  // Filter conditions
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || 
                          s.registryId.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || s.placementStatus === statusFilter;
    
    const matchesSkills = selectedSkills.length === 0 || 
                          selectedSkills.every(skill => s.skills.includes(skill));

    return matchesSearch && matchesStatus && matchesSkills;
  });

  const handleSelectStudent = (student) => {
    setSelectedStudent(student);
    setDrawerOpen(true);
  };

  return (
    <div className="dashboard-layout animate-fade-in">
      {/* Sidebar Filters */}
      <aside className="sidebar glass-panel" style={{ width: '300px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, hsl(var(--secondary)) 0%, hsl(var(--primary)) 100%)',
            padding: '8px',
            borderRadius: '10px',
            color: '#fff'
          }}>
            <Users size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Recruiter Panel</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Class Directory</span>
          </div>
        </div>

        {/* Filters Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Search Student</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="input-field"
                placeholder="Name or registry ID..."
                style={{ width: '100%', paddingLeft: '38px' }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '15px', color: 'hsl(var(--text-muted))' }} />
            </div>
          </div>

          <div className="input-group" style={{ marginBottom: 0 }}>
            <label className="input-label">Placement Status</label>
            <select
              className="input-field"
              style={{ background: 'hsl(var(--bg-surface))', cursor: 'pointer' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Students</option>
              <option value="Available">Available Only</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Placed">Already Placed</option>
            </select>
          </div>

          <div>
            <label className="input-label" style={{ marginBottom: '10px', display: 'block' }}>Filter by DevOps Skills</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {allSkills.map(skill => {
                const isSelected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    onClick={() => handleToggleSkill(skill)}
                    style={{
                      border: '1px solid',
                      borderRadius: '100px',
                      padding: '6px 12px',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      backgroundColor: isSelected ? 'hsl(var(--secondary) / 0.15)' : 'hsl(var(--bg-surface))',
                      borderColor: isSelected ? 'hsl(var(--secondary))' : 'hsl(var(--border-color))',
                      color: isSelected ? 'hsl(var(--secondary))' : 'hsl(var(--text-secondary))'
                    }}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
            {selectedSkills.length > 0 && (
              <button 
                onClick={() => setSelectedSkills([])} 
                style={{ background: 'none', border: 'none', color: 'hsl(var(--accent-red))', fontSize: '0.75rem', marginTop: '12px', cursor: 'pointer' }}
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid hsl(var(--border-color))', paddingTop: '20px' }}>
          <button onClick={logout} className="btn btn-secondary" style={{ width: '100%' }}>
            <LogOut size={16} />
            <span>Leave Dashboard</span>
          </button>
        </div>
      </aside>

      {/* Main Grid View & Preview Panel (Split Panel) */}
      <main className="main-content" style={{ padding: '40px 24px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <span style={{ fontSize: '0.85rem', color: 'hsl(var(--primary))', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Recruitment Center
            </span>
            <h1 style={{ fontSize: '2.25rem', marginTop: '4px' }}>DevOps & Automation Roster</h1>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={refreshData} className="btn btn-secondary" style={{ padding: '12px' }} title="Reload roster">
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        <div className={`split-pane ${drawerOpen && selectedStudent ? 'pane-open' : ''}`}>
          {/* Roster Cards Column */}
          <div>
            <div className="student-list-grid">
              {filteredStudents.length > 0 ? (
                filteredStudents.map(student => {
                  const hasResume = !!student.resumeUrl;
                  const isSelected = selectedStudent && selectedStudent._id === student._id;
                  
                  return (
                    <div 
                      key={student._id} 
                      onClick={() => handleSelectStudent(student)}
                      className="glass-card" 
                      style={{ 
                        cursor: 'pointer',
                        borderColor: isSelected ? 'hsl(var(--primary))' : 'hsl(var(--border-color) / 0.8)',
                        boxShadow: isSelected ? '0 0 25px 0 hsl(var(--primary) / 0.2)' : 'var(--shadow-sm)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                        <div>
                          <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'hsl(var(--text-muted))' }}>
                            {student.registryId}
                          </span>
                          <h4 style={{ fontSize: '1.1rem', marginTop: '2px' }}>{student.name}</h4>
                        </div>

                        <span className={`badge ${
                          student.placementStatus === 'Placed' ? 'badge-success' : 
                          student.placementStatus === 'Shortlisted' ? 'badge-info' : 'badge-warning'
                        }`} style={{ fontSize: '0.65rem' }}>
                          {student.placementStatus}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.825rem', color: 'hsl(var(--text-secondary))', marginBottom: '16px' }}>
                        <GraduationCap size={16} />
                        <span>GPA: <strong>{student.gpa.toFixed(2)}</strong></span>
                      </div>

                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '18px' }}>
                        {student.skills.slice(0, 4).map((s, idx) => (
                          <span key={idx} style={{ fontSize: '0.7rem', backgroundColor: 'hsl(var(--bg-surface))', padding: '2px 8px', borderRadius: '4px', border: '1px solid hsl(var(--border-color))' }}>
                            {s}
                          </span>
                        ))}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--border-color) / 0.5)', paddingTop: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          {student.portfolioUrl && (
                            <span style={{ color: 'hsl(var(--primary))' }} title="Has Portfolio">
                              <Link2 size={16} />
                            </span>
                          )}
                          {hasResume && (
                            <span style={{ color: student.resumeVerified ? 'hsl(var(--accent-green))' : 'hsl(var(--accent-orange))' }} title={student.resumeVerified ? "Resume Verified" : "Resume Pending Verification"}>
                              <FileText size={16} />
                            </span>
                          )}
                        </div>

                        <span style={{ fontSize: '0.8rem', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                          <span>View Profile</span>
                          <ChevronRight size={14} />
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '64px', color: 'hsl(var(--text-muted))' }}>
                  No students found matching your criteria. Try adjusting the skill filters.
                </div>
              )}
            </div>
          </div>

          {/* Right Inline Resume Preview Panel */}
          {drawerOpen && selectedStudent && (
            <div className="resume-preview-drawer glass-panel" style={{ border: '1px solid hsl(var(--primary) / 0.2)' }}>
              <div className="resume-preview-header">
                <div>
                  <h3 style={{ fontSize: '1.25rem' }}>{selectedStudent.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>{selectedStudent.registryId}</span>
                </div>
                <button onClick={() => setDrawerOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.7 }}>
                  <X size={20} />
                </button>
              </div>

              {/* Recruiter Options Toolbar */}
              <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid hsl(var(--border-color))',
                backgroundColor: 'hsl(var(--bg-surface))',
                display: 'flex',
                gap: '12px'
              }}>
                <button 
                  onClick={() => handleShortlistStudent(selectedStudent)}
                  className={`btn ${selectedStudent.placementStatus === 'Shortlisted' ? 'btn-danger' : 'btn-cyber'}`}
                  style={{ flex: 1, padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  <Sparkles size={16} />
                  <span>{selectedStudent.placementStatus === 'Shortlisted' ? 'Remove Shortlist' : 'Shortlist Candidate'}</span>
                </button>
                
                {selectedStudent.portfolioUrl && (
                  <a 
                    href={selectedStudent.portfolioUrl} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="btn btn-secondary" 
                    style={{ padding: '8px 12px' }}
                  >
                    <ExternalLink size={16} />
                  </a>
                )}
              </div>

              {/* Inline Preview Body */}
              <div className="resume-preview-body">
                {selectedStudent.resumeUrl ? (
                  <>
                    <iframe 
                      src={selectedStudent.resumeUrl} 
                      className="resume-iframe"
                      title={`${selectedStudent.name} Resume`}
                    />
                    
                    {/* Floating Info Overlay showing verifying state */}
                    <div style={{
                      position: 'absolute',
                      bottom: '16px',
                      left: '16px',
                      right: '16px',
                      padding: '10px 14px',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      backdropFilter: 'blur(5px)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {selectedStudent.resumeVerified ? (
                          <>
                            <CheckCircle size={14} style={{ color: 'hsl(var(--accent-green))' }} />
                            <span style={{ color: '#fff' }}>Verified by Administrator</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle size={14} style={{ color: 'hsl(var(--accent-orange))' }} />
                            <span style={{ color: 'hsl(var(--text-secondary))' }}>Pending Tutor Verification</span>
                          </>
                        )}
                      </div>
                      
                      <a href={selectedStudent.resumeUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--secondary))', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <span>Full PDF</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="resume-placeholder">
                    <FileText size={48} style={{ color: 'hsl(var(--text-muted))', marginBottom: '16px' }} />
                    <h4>No Resume Available</h4>
                    <p style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                      This student has not yet uploaded or linked a resume URL to their profile.
                    </p>
                  </div>
                )}
              </div>

              {/* Dynamic structured profile preview underneath iframe */}
              <div style={{
                padding: '20px',
                borderTop: '1px solid hsl(var(--border-color))',
                backgroundColor: 'hsl(var(--bg-surface))',
                maxHeight: '220px',
                overflowY: 'auto'
              }}>
                <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', textTransform: 'uppercase', color: 'hsl(var(--text-muted))' }}>Student Bio & Skills</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
                  <div><strong>DevOps Skills:</strong> {selectedStudent.skills.join(', ')}</div>
                  <div><strong>Academic GPA:</strong> {selectedStudent.gpa.toFixed(2)}</div>
                  <div><strong>Tutor Remarks:</strong> <span style={{ color: 'hsl(var(--text-secondary))', fontStyle: 'italic' }}>{selectedStudent.notes || 'No comments added.'}</span></div>
                  
                  {/* Contact Info (Revealed on click) */}
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid hsl(var(--border-color) / 0.5)', display: 'flex', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Mail size={14} /> <span>{selectedStudent.email || 'N/A'}</span></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Phone size={14} /> <span>{selectedStudent.phone || 'N/A'}</span></div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ==========================================
// 4. STUDENT PORTAL
// ==========================================
function StudentPortal({ student, setStudent, isSandbox, students, setStudents, logout, showAlert }) {
  const [email, setEmail] = useState(student.email || '');
  const [phone, setPhone] = useState(student.phone || '');
  const [portfolioUrl, setPortfolioUrl] = useState(student.portfolioUrl || '');
  const [resumeUrl, setResumeUrl] = useState(student.resumeUrl || '');
  const [skills, setSkills] = useState(student.skills.join(', ') || '');
  const [password, setPassword] = useState('');
  const [updating, setUpdating] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);

    const skillList = skills.split(',').map(s => s.trim()).filter(Boolean);
    const resumeChanged = resumeUrl !== student.resumeUrl;

    if (isSandbox) {
      setTimeout(() => {
        // Update local mock array
        const updated = students.map(s => {
          if (s.registryId === student.registryId) {
            return {
              ...s,
              email,
              phone,
              portfolioUrl,
              resumeUrl,
              skills: skillList,
              // If resume link changed, reset verification badge
              resumeVerified: resumeChanged ? false : s.resumeVerified,
              updatedAt: new Date().toISOString()
            };
          }
          return s;
        });

        setStudents(updated);
        localStorage.setItem('sandbox_students', JSON.stringify(updated));

        // Sync local student view state
        const currentProfile = updated.find(s => s.registryId === student.registryId);
        setStudent(currentProfile);

        showAlert('Profile updated successfully (Sandbox Demo). Resume verification reset if changed.');
        setUpdating(false);
      }, 1000);
      return;
    }

    // Live Backend Student Profile update
    try {
      const payload = {
        email,
        phone,
        portfolioUrl,
        resumeUrl,
        skills: skillList
      };

      if (password) payload.password = password;

      const res = await fetch(`${API_BASE}/student/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setStudent(data.student);
        showAlert('Profile information saved. Resume verification reset if new link supplied.', 'success');
        setPassword('');
      } else {
        showAlert(data.message || 'Failed to update.', 'error');
      }
    } catch (err) {
      showAlert('API network connection failed.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  // Timeline indicator helper calculations
  const stepIndex = 
    student.placementStatus === 'Placed' ? 4 : 
    student.placementStatus === 'Shortlisted' || student.placementStatus === 'Interviewing' ? 3 :
    student.resumeVerified ? 2 : 
    student.resumeUrl ? 1 : 0;

  return (
    <div className="dashboard-layout animate-fade-in">
      <aside className="sidebar glass-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--secondary)) 100%)',
            padding: '8px',
            borderRadius: '10px',
            color: '#fff'
          }}>
            <User size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{student.name}</h3>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>Student Workspace</span>
          </div>
        </div>

        {/* Credentials Box */}
        <div style={{
          backgroundColor: 'hsl(var(--bg-surface))',
          padding: '16px',
          borderRadius: '8px',
          border: '1px solid hsl(var(--border-color))',
          marginTop: '16px'
        }}>
          <div style={{ fontWeight: 600, fontSize: '0.8rem', color: 'hsl(var(--secondary))', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={12} />
            <span>Default Registry Password</span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginBottom: '8px' }}>
            Your calculated default password for placement systems is:
          </p>
          <div style={{
            fontFamily: 'monospace',
            backgroundColor: 'hsl(var(--bg-card))',
            padding: '8px',
            borderRadius: '4px',
            fontSize: '0.85rem',
            textAlign: 'center',
            color: 'hsl(var(--accent-orange))',
            border: '1px solid hsl(var(--border-color) / 0.5)'
          }}>
            {student.computedPassword}
          </div>
        </div>

        {/* Progress Tracker Stepper */}
        <div style={{ marginTop: '24px' }}>
          <h4 style={{ fontSize: '0.875rem', textTransform: 'uppercase', color: 'hsl(var(--text-muted))', letterSpacing: '0.05em' }}>
            Placement Status Tracking
          </h4>

          <div className="timeline">
            <div className={`timeline-item ${stepIndex >= 0 ? 'completed' : ''} ${stepIndex === 0 ? 'active' : ''}`}>
              <div className="timeline-marker">
                {stepIndex > 0 ? <Check size={12} style={{ color: 'hsl(var(--accent-green))' }} /> : '1'}
              </div>
              <div className="timeline-content">
                <div className="timeline-title">Registered</div>
                <div className="timeline-desc">Student account added to registry</div>
              </div>
            </div>

            <div className={`timeline-item ${stepIndex >= 1 ? 'completed' : ''} ${stepIndex === 1 ? 'active' : ''}`}>
              <div className="timeline-marker">
                {stepIndex > 1 ? <Check size={12} style={{ color: 'hsl(var(--accent-green))' }} /> : '2'}
              </div>
              <div className="timeline-content">
                <div className="timeline-title">Resume Linked</div>
                <div className="timeline-desc">Document URL added for review</div>
              </div>
            </div>

            <div className={`timeline-item ${stepIndex >= 2 ? 'completed' : ''} ${stepIndex === 2 ? 'active' : ''}`}>
              <div className="timeline-marker">
                {stepIndex > 2 ? <Check size={12} style={{ color: 'hsl(var(--accent-green))' }} /> : '3'}
              </div>
              <div className="timeline-content">
                <div className="timeline-title">Resume Verified</div>
                <div className="timeline-desc">Tutor reviewed and approved resume</div>
              </div>
            </div>

            <div className={`timeline-item ${stepIndex >= 3 ? 'completed' : ''} ${stepIndex === 3 ? 'active' : ''}`}>
              <div className="timeline-marker">
                {stepIndex > 3 ? <Check size={12} style={{ color: 'hsl(var(--accent-green))' }} /> : '4'}
              </div>
              <div className="timeline-content">
                <div className="timeline-title">Shortlisted / Interviewing</div>
                <div className="timeline-desc">Recruiter marked profile for review</div>
              </div>
            </div>

            <div className={`timeline-item ${stepIndex >= 4 ? 'completed' : ''} ${stepIndex === 4 ? 'active' : ''}`}>
              <div className="timeline-marker">
                {stepIndex === 4 ? <Check size={12} style={{ color: 'hsl(var(--accent-green))' }} /> : '5'}
              </div>
              <div className="timeline-content">
                <div className="timeline-title">Placed!</div>
                <div className="timeline-desc">Successfully placed at drive</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid hsl(var(--border-color))', paddingTop: '20px' }}>
          <button onClick={logout} className="btn btn-secondary" style={{ width: '100%' }}>
            <LogOut size={16} />
            <span>Leave Workspace</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header style={{ marginBottom: '32px' }}>
          <span style={{ fontSize: '0.85rem', color: 'hsl(var(--secondary))', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Student Profile Dashboard
          </span>
          <h1 style={{ fontSize: '2.25rem', marginTop: '4px' }}>Welcome, {student.name}</h1>
          <p style={{ color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
            Manage your credentials, update your portfolio and resume link, and watch your placement cycle progress.
          </p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '32px' }}>
          <div className="glass-panel" style={{ borderRadius: 'var(--radius-lg)', padding: '32px' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '24px', borderBottom: '1px solid hsl(var(--border-color))', paddingBottom: '12px' }}>
              Update Profile Details
            </h3>

            <form onSubmit={handleUpdateProfile}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="email@bca.devops.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Contact Number</label>
                  <input
                    type="tel"
                    className="input-field"
                    placeholder="+91 XXXXX XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">DevOps Skills (Comma-separated)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Docker, AWS, Terraform, CI/CD"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Github Portfolio URL</label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://github.com/my-username"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                  />
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Resume PDF Document Link</label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://raw.githubusercontent.com/.../resume.pdf"
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '4px' }}>
                    Note: Updating your resume link will automatically reset your verified status. Your tutor will need to verify the new document.
                  </span>
                </div>

                <div className="input-group" style={{ gridColumn: 'span 2', borderTop: '1px solid hsl(var(--border-color) / 0.5)', paddingTop: '20px', marginTop: '10px' }}>
                  <label className="input-label">Change Password (Leave blank to keep default)</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder="Enter new custom password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '24px' }} disabled={updating}>
                {updating ? <RefreshCw size={18} className="animate-spin" /> : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Verification Card Status */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-card" style={{
              background: student.resumeVerified ? 'linear-gradient(135deg, rgba(6, 78, 59, 0.2) 0%, hsl(var(--bg-surface)) 100%)' : 'linear-gradient(135deg, rgba(146, 64, 14, 0.15) 0%, hsl(var(--bg-surface)) 100%)',
              borderColor: student.resumeVerified ? 'hsl(var(--accent-green) / 0.3)' : 'hsl(var(--accent-orange) / 0.3)'
            }}>
              <h4 style={{ fontSize: '1.05rem', marginBottom: '12px' }}>Resume Status</h4>
              
              {student.resumeUrl ? (
                <>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '14px' }}>
                    {student.resumeVerified ? (
                      <>
                        <CheckCircle size={18} style={{ color: 'hsl(var(--accent-green))' }} />
                        <span style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-green))', fontWeight: 600 }}>Verified</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={18} style={{ color: 'hsl(var(--accent-orange))' }} />
                        <span style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-orange))', fontWeight: 600 }}>Awaiting Verification</span>
                      </>
                    )}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                    {student.resumeVerified 
                      ? 'Your resume has been reviewed and verified by your tutor. It is now fully visible to partner recruiters.'
                      : 'You have linked a resume. Your tutor will inspect it shortly to verify its contents for the placement drives.'
                    }
                  </p>
                  
                  <div style={{ marginTop: '16px' }}>
                    <a href={student.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ width: '100%', fontSize: '0.8rem', padding: '8px 12px' }}>
                      <Eye size={14} />
                      <span>View PDF</span>
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
                    <X size={18} style={{ color: 'hsl(var(--accent-red))' }} />
                    <span style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-red))', fontWeight: 600 }}>No Resume Linked</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                    Please link a PDF resume URL immediately. Recruiting companies cannot view your profile during search cycles without a linked document.
                  </p>
                </>
              )}
            </div>

            {/* Profile Completeness Card */}
            <div className="glass-card" style={{
              background: !student.portfolioUrl || !student.resumeUrl ? 'linear-gradient(135deg, rgba(127, 29, 29, 0.15) 0%, hsl(var(--bg-surface)) 100%)' : 'none',
              borderColor: !student.portfolioUrl || !student.resumeUrl ? 'hsl(var(--accent-red) / 0.3)' : 'hsl(var(--border-color))'
            }}>
              <h4 style={{ fontSize: '1.05rem', marginBottom: '12px' }}>Data Gaps Checklist</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.825rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Portfolio URL:</span>
                  {student.portfolioUrl ? (
                    <span style={{ color: 'hsl(var(--accent-green))', fontWeight: 600 }}>Linked</span>
                  ) : (
                    <span style={{ color: 'hsl(var(--accent-red))', fontWeight: 600 }}>Missing</span>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Resume PDF URL:</span>
                  {student.resumeUrl ? (
                    <span style={{ color: 'hsl(var(--accent-green))', fontWeight: 600 }}>Linked</span>
                  ) : (
                    <span style={{ color: 'hsl(var(--accent-red))', fontWeight: 600 }}>Missing</span>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Tutor Verification:</span>
                  {student.resumeVerified ? (
                    <span style={{ color: 'hsl(var(--accent-green))', fontWeight: 600 }}>Approved</span>
                  ) : (
                    <span style={{ color: 'hsl(var(--accent-orange))', fontWeight: 600 }}>Pending</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
