import { useEffect, useState } from 'react';
import { LayoutGrid, Calendar, Building2, LogOut, GraduationCap } from 'lucide-react';
import api from './api';
import PublicLanding from './components/PublicLanding';
import VisualSeatPlanner from './components/VisualSeatPlanner';
import ExamManager from './components/ExamManager';
import InfrastructureManager from './components/InfrastructureManager';
import StudentPortal from './components/StudentPortal';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState('planner');

  const [exams, setExams] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [halls, setHalls] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('seatwise_token');
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('seatwise_token'))
      .finally(() => setAuthChecked(true));
  }, []);

  async function loadAdminData() {
    try {
      const [exRes, bRes, hRes, dRes, subRes, stuRes] = await Promise.all([
        api.get('/exams'),
        api.get('/infrastructure/buildings'),
        api.get('/infrastructure/halls'),
        api.get('/infrastructure/departments'),
        api.get('/infrastructure/subjects'),
        api.get('/students'),
      ]);
      setExams(exRes.data);
      setBuildings(bRes.data);
      setHalls(hRes.data);
      setDepartments(dRes.data);
      setSubjects(subRes.data);
      setStudents(stuRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  }

  useEffect(() => {
    if (user && (user.role === 'admin' || user.role === 'officer')) {
      loadAdminData();
    }
  }, [user]);

  function handleLogout() {
    localStorage.removeItem('seatwise_token');
    setUser(null);
  }

  const totalCapacity = halls.reduce((sum, h) => sum + (h.capacity || 0), 0);

  return (
    <div>
      <header className="navbar no-print">
        <div className="container navbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <GraduationCap size={20} />
            </div>
            <span>SeatWise</span>
            <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--muted)' }}>
              Smart Examination Seating
            </span>
          </div>

          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="badge badge-blue">{user.role.toUpperCase()}</span>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{user.name}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      {!authChecked ? (
        <div className="container" style={{ paddingTop: 40 }}>Loading SeatWise...</div>
      ) : !user ? (
        <PublicLanding onLoginSuccess={setUser} />
      ) : user.role === 'student' ? (
        <StudentPortal />
      ) : (
        <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
          <div className="grid-stats">
            <div className="card">
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>TOTAL HALL CAPACITY</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 4 }}>{totalCapacity}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{halls.length} halls across {buildings.length} buildings</div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>REGISTERED STUDENTS</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 4 }}>{students.length}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{departments.length} departments</div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 600 }}>EXAMINATIONS</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 4 }}>{exams.length}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                {exams.filter((e) => e.status === 'published').length} published &amp; locked
              </div>
            </div>
          </div>

          <div className="tabs">
            <button className={`tab ${activeTab === 'planner' ? 'active' : ''}`} onClick={() => setActiveTab('planner')}>
              <LayoutGrid size={16} /> Visual Seat Planner
            </button>
            <button className={`tab ${activeTab === 'exams' ? 'active' : ''}`} onClick={() => setActiveTab('exams')}>
              <Calendar size={16} /> Exams &amp; Conflict Detection
            </button>
            <button className={`tab ${activeTab === 'infra' ? 'active' : ''}`} onClick={() => setActiveTab('infra')}>
              <Building2 size={16} /> Halls &amp; Students
            </button>
          </div>

          {activeTab === 'planner' && <VisualSeatPlanner exams={exams} onExamsChanged={loadAdminData} />}
          {activeTab === 'exams' && (
            <ExamManager exams={exams} subjects={subjects} halls={halls} students={students} onExamCreated={loadAdminData} />
          )}
          {activeTab === 'infra' && (
            <InfrastructureManager
              buildings={buildings}
              halls={halls}
              departments={departments}
              students={students}
              onRefresh={loadAdminData}
            />
          )}
        </main>
      )}
    </div>
  );
}
