import { useState } from 'react';
import { CalendarPlus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../api';

export default function ExamManager({ exams, subjects, halls, students, onExamCreated }) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0]?._id || '');
  const [date, setDate] = useState('2026-12-26');
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('12:30');
  const [selectedHalls, setSelectedHalls] = useState([]);
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('ALL');
  const [conflictReport, setConflictReport] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const filteredStudents =
    selectedDeptFilter === 'ALL'
      ? students
      : students.filter((s) => s.department?.code === selectedDeptFilter);

  function toggleHall(id) {
    setSelectedHalls((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function runConflictCheck() {
    setError('');
    setConflictReport(null);
    try {
      const { data } = await api.post('/exams/check-conflicts', {
        date,
        startTime,
        endTime,
        hallIds: selectedHalls,
        studentIds: filteredStudents.map((s) => s._id),
      });
      setConflictReport(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Conflict check failed');
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/exams', {
        title,
        subject: subject || subjects[0]?._id,
        date,
        startTime,
        endTime,
        halls: selectedHalls,
        students: filteredStudents.map((s) => s._id),
      });
      setSuccess('Examination created cleanly with zero conflicts!');
      setTitle('');
      setConflictReport(null);
      onExamCreated();
    } catch (err) {
      if (err.response?.status === 409) {
        setConflictReport(err.response.data.conflicts);
      }
      setError(err.response?.data?.error || 'Failed to create exam');
    }
  }

  const depts = Array.from(new Set(students.map((s) => s.department?.code).filter(Boolean)));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, alignItems: 'start' }}>
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CalendarPlus size={18} color="var(--primary)" />
          Schedule New Examination
        </h3>
        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleCreate} style={{ display: 'grid', gap: 12 }}>
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Exam Title</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Final Theory Exam" required />
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Subject</label>
            <select className="select" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Date</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Start</label>
              <input className="input" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>End</label>
              <input className="input" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Candidate Group ({filteredStudents.length} students)</label>
            <select className="select" value={selectedDeptFilter} onChange={(e) => setSelectedDeptFilter(e.target.value)}>
              <option value="ALL">All Departments ({students.length} students)</option>
              {depts.map((d) => (
                <option key={d} value={d}>{d} Department</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 6 }}>Select Examination Halls</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {halls.map((h) => {
                const active = selectedHalls.includes(h._id);
                return (
                  <button
                    key={h._id}
                    type="button"
                    onClick={() => toggleHall(h._id)}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                  >
                    {h.code} ({h.capacity} seats)
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-outline" onClick={runConflictCheck}>
              Check Conflicts &amp; Capacity
            </button>
            <button type="submit" className="btn btn-primary">
              Create Exam
            </button>
          </div>
        </form>

        {conflictReport && (
          <div className={`alert ${conflictReport.hasConflicts ? 'alert-danger' : 'alert-success'}`} style={{ marginTop: 14 }}>
            {conflictReport.hasConflicts ? (
              <div>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <AlertTriangle size={16} /> Conflicts / Capacity Issues Detected
                </div>
                {conflictReport.studentConflicts.map((c) => (
                  <div key={c.examId}>• Student overlap with "{c.title}" ({c.time}): {c.overlappingStudentCount} students</div>
                ))}
                {conflictReport.hallConflicts.map((c) => (
                  <div key={c.examId}>• Hall double-booked with "{c.title}" ({c.time})</div>
                ))}
                {conflictReport.capacityIssue && (
                  <div>
                    • Insufficient capacity: {conflictReport.capacityIssue.required} students vs {conflictReport.capacityIssue.available} seats (shortfall: {conflictReport.capacityIssue.shortfall})
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <CheckCircle2 size={16} /> No timetable conflicts. Capacity OK ({conflictReport.studentCount} / {conflictReport.totalCapacity} seats).
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Scheduled Examinations</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam</th>
                <th>Date &amp; Time</th>
                <th>Halls</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((ex) => (
                <tr key={ex._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{ex.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{ex.subject?.code}</div>
                  </td>
                  <td>
                    <div>{ex.date}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{ex.startTime}–{ex.endTime}</div>
                  </td>
                  <td>{ex.halls?.map((h) => h.code).join(', ')}</td>
                  <td>
                    <span className={`badge ${ex.status === 'published' ? 'badge-green' : ex.status === 'allocated' ? 'badge-blue' : 'badge-amber'}`}>
                      {ex.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
