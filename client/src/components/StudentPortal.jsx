import { useEffect, useState } from 'react';
import { Printer, Ticket, Calendar, MapPin, Building2, Clock } from 'lucide-react';
import api from '../api';

export default function StudentPortal() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/student-portal/my-exams')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load student exams'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container" style={{ paddingTop: 28 }}><div className="card">Loading your examination schedule...</div></div>;
  if (error) return <div className="container" style={{ paddingTop: 28 }}><div className="alert alert-danger">{error}</div></div>;

  const { student, exams } = data;

  return (
    <div className="container" style={{ paddingTop: 28, paddingBottom: 48 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Student Examination Portal</h2>
          <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
            View your published examination timetable, hall details, and printable hall ticket.
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} />
          Download / Print Hall Ticket
        </button>
      </div>

      {/* Printable Hall Ticket */}
      <div className="card hall-ticket" style={{ border: '1.5px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--text)', paddingBottom: 14, marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.06em' }}>
              SEATWISE UNIVERSITY EXAMINATION CELL
            </div>
            <h2 style={{ margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ticket size={20} /> Official Examination Hall Ticket
            </h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>ROLL NUMBER</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{student.rollNumber}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 20, background: '#f8fafc', padding: 14, borderRadius: 8 }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Candidate Name</div>
            <div style={{ fontWeight: 600 }}>{student.name}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Department</div>
            <div style={{ fontWeight: 600 }}>{student.department?.name} ({student.department?.code})</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Semester</div>
            <div style={{ fontWeight: 600 }}>Semester {student.semester}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Published Exams</div>
            <div style={{ fontWeight: 600 }}>{exams.length}</div>
          </div>
        </div>

        {exams.length === 0 ? (
          <div className="alert alert-warning">No published examination allocations available yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Subject / Exam</th>
                  <th>Building &amp; Hall</th>
                  <th>Seat No.</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((ex) => (
                  <tr key={ex.examId}>
                    <td>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Calendar size={14} /> {ex.date}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={13} /> {ex.startTime} – {ex.endTime}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ex.subject?.code} — {ex.subject?.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{ex.title}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Building2 size={14} /> {ex.hall?.building?.name} (Floor {ex.hall?.floor})
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={13} /> {ex.hall?.name} [{ex.hall?.code}]
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue" style={{ fontSize: '0.9rem', padding: '5px 12px' }}>
                        {ex.seatLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ marginTop: 20, paddingTop: 12, borderTop: '1px dashed var(--border)', fontSize: '0.78rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between' }}>
          <span>Report to your examination hall 20 minutes prior to start time.</span>
          <span>Verified by SeatWise Automated Allocation</span>
        </div>
      </div>
    </div>
  );
}
