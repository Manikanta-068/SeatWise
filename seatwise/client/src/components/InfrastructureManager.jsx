
import { useState } from 'react';
import { Building2, Plus, Users, UserPlus } from 'lucide-react';
import api from '../api';

export default function InfrastructureManager({ buildings, halls, departments, students, onRefresh }) {
  const [bName, setBName] = useState('');
  const [bCode, setBCode] = useState('');
  const [bFloors, setBFloors] = useState(2);

  const [hName, setHName] = useState('');
  const [hCode, setHCode] = useState('');
  const [hBuilding, setHBuilding] = useState(buildings[0]?._id || '');
  const [hFloor, setHFloor] = useState(1);
  const [hRows, setHRows] = useState(5);
  const [hCols, setHCols] = useState(6);

  const [stuSearch, setStuSearch] = useState('');
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [stuRoll, setStuRoll] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuDepartment, setStuDepartment] = useState('');
  const [stuSemester, setStuSemester] = useState(1);

  const [err, setErr] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  async function addBuilding(e) {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/infrastructure/buildings', {
        name: bName, code: bCode, floors: Number(bFloors)
      });
      setBName('');
      setBCode('');
      await onRefresh();
    } catch (error) {
      setErr(error.response?.data?.error || 'Failed to add building');
    }
  }

  async function addHall(e) {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/infrastructure/halls', {
        name: hName,
        code: hCode,
        building: hBuilding || buildings[0]?._id,
        floor: Number(hFloor),
        rows: Number(hRows),
        cols: Number(hCols),
      });
      setHName('');
      setHCode('');
      await onRefresh();
    } catch (error) {
      setErr(error.response?.data?.error || 'Failed to add hall');
    }
  }

  async function addStudent(e) {
    e.preventDefault();
    setErr('');
    setSuccess('');
    setSaving(true);

    try {
      await api.post('/students', {
        rollNumber: stuRoll.trim().toUpperCase(),
        name: stuName.trim(),
        email: stuEmail.trim().toLowerCase(),
        department: stuDepartment,
        semester: Number(stuSemester),
      });

      setStuRoll('');
      setStuName('');
      setStuEmail('');
      setStuDepartment('');
      setStuSemester(1);
      setShowStudentForm(false);

      await onRefresh();
      setSuccess('Student added successfully!');
    } catch (error) {
      setErr(error.response?.data?.error || 'Failed to add student. Check details.');
    } finally {
      setSaving(false);
    }
  }

  const visibleStudents = students.filter(
    (s) =>
      !stuSearch.trim() ||
      s.rollNumber.toLowerCase().includes(stuSearch.toLowerCase()) ||
      s.name.toLowerCase().includes(stuSearch.toLowerCase())
  );

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {err && <div className="alert alert-danger">{err}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="card">
          <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} color="var(--primary)" /> Buildings ({buildings.length})
          </h3>
          <form onSubmit={addBuilding} style={{ display: 'grid', gridTemplateColumns: '1fr 90px 70px auto', gap: 8, marginBottom: 14 }}>
            <input className="input" placeholder="Building Name" value={bName} onChange={(e) => setBName(e.target.value)} required />
            <input className="input" placeholder="Code" value={bCode} onChange={(e) => setBCode(e.target.value)} required />
            <input className="input" type="number" min={1} value={bFloors} onChange={(e) => setBFloors(e.target.value)} />
            <button className="btn btn-primary btn-sm" type="submit"><Plus size={15} /></button>
          </form>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Name</th><th>Floors</th></tr></thead>
              <tbody>
                {buildings.map((b) => (
                  <tr key={b._id}><td><strong>{b.code}</strong></td><td>{b.name}</td><td>{b.floors}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Examination Halls ({halls.length})</h3>
          <form onSubmit={addHall} style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
              <input className="input" placeholder="Hall Name" value={hName} onChange={(e) => setHName(e.target.value)} required />
              <input className="input" placeholder="Hall Code" value={hCode} onChange={(e) => setHCode(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 75px 75px 75px auto', gap: 8 }}>
              <select className="select" value={hBuilding} onChange={(e) => setHBuilding(e.target.value)} required>
                {buildings.map((b) => <option key={b._id} value={b._id}>{b.code}</option>)}
              </select>
              <input className="input" type="number" min={0} title="Floor" value={hFloor} onChange={(e) => setHFloor(e.target.value)} />
              <input className="input" type="number" min={1} title="Rows" value={hRows} onChange={(e) => setHRows(e.target.value)} />
              <input className="input" type="number" min={1} title="Cols" value={hCols} onChange={(e) => setHCols(e.target.value)} />
              <button className="btn btn-primary btn-sm" type="submit"><Plus size={15} /></button>
            </div>
          </form>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Code</th><th>Building</th><th>Grid</th><th>Capacity</th></tr></thead>
              <tbody>
                {halls.map((h) => (
                  <tr key={h._id}>
                    <td><strong>{h.code}</strong></td>
                    <td>{h.building?.code} (F{h.floor})</td>
                    <td>{h.rows}×{h.cols}</td>
                    <td><span className="badge badge-blue">{h.capacity}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="var(--primary)" /> Registered Students ({students.length})
          </h3>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={() => {
              setShowStudentForm(!showStudentForm);
              setErr('');
              setSuccess('');
            }}>
              <UserPlus size={15} /> Add Student
            </button>

            {departments.map((d) => (
              <span key={d._id} className="badge" style={{ backgroundColor: `${d.color}18`, color: d.color }}>
                {d.code}
              </span>
            ))}

            <input className="input" style={{ width: 220 }} placeholder="Filter roll or name..."
              value={stuSearch} onChange={(e) => setStuSearch(e.target.value)} />
          </div>
        </div>

        {showStudentForm && (
          <form onSubmit={addStudent} className="card" style={{ background: 'var(--surface)', marginBottom: 16, display: 'grid', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Register New Student</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <input className="input" placeholder="Roll Number" value={stuRoll}
                onChange={(e) => setStuRoll(e.target.value)} required />

              <input className="input" placeholder="Student Name" value={stuName}
                onChange={(e) => setStuName(e.target.value)} required />

              <input className="input" type="email" placeholder="Email Address" value={stuEmail}
                onChange={(e) => setStuEmail(e.target.value)} required />

              <select className="select" value={stuDepartment}
                onChange={(e) => setStuDepartment(e.target.value)} required>
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                ))}
              </select>

              <select className="select" value={stuSemester}
                onChange={(e) => setStuSemester(e.target.value)} required>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>Semester {sem}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" type="submit" disabled={saving || departments.length === 0}>
                {saving ? 'Saving...' : 'Save Student'}
              </button>
              <button className="btn btn-outline" type="button" onClick={() => setShowStudentForm(false)}>
                Cancel
              </button>
            </div>

            {departments.length === 0 && <p>No departments available. Add a department first.</p>}
          </form>
        )}

        <div className="table-wrap" style={{ maxHeight: 320, overflowY: 'auto' }}>
          <table>
            <thead><tr><th>Roll Number</th><th>Name</th><th>Department</th><th>Semester</th></tr></thead>
            <tbody>
              {visibleStudents.map((s) => (
                <tr key={s._id}>
                  <td><strong>{s.rollNumber}</strong></td>
                  <td>{s.name}</td>
                  <td>
                    <span className="badge" style={{ backgroundColor: `${s.department?.color || '#2563eb'}18`, color: s.department?.color || '#2563eb' }}>
                      {s.department?.code}
                    </span>
                  </td>
                  <td>Sem {s.semester}</td>
                </tr>
              ))}
              {visibleStudents.length === 0 && (
                <tr><td colSpan="4">No students found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
