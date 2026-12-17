import { useState } from 'react';
import { Building2, Plus, Users } from 'lucide-react';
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
  const [err, setErr] = useState('');

  async function addBuilding(e) {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/infrastructure/buildings', { name: bName, code: bCode, floors: Number(bFloors) });
      setBName('');
      setBCode('');
      onRefresh();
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
      onRefresh();
    } catch (error) {
      setErr(error.response?.data?.error || 'Failed to add hall');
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        {/* Buildings */}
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

        {/* Halls */}
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Examination Halls ({halls.length})</h3>
          <form onSubmit={addHall} style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 8 }}>
              <input className="input" placeholder="Hall Name" value={hName} onChange={(e) => setHName(e.target.value)} required />
              <input className="input" placeholder="Hall Code" value={hCode} onChange={(e) => setHCode(e.target.value)} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 75px 75px 75px auto', gap: 8 }}>
              <select className="select" value={hBuilding} onChange={(e) => setHBuilding(e.target.value)}>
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

      {/* Departments & Students */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="var(--primary)" /> Registered Students ({students.length})
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {departments.map((d) => (
              <span key={d._id} className="badge" style={{ backgroundColor: `${d.color}18`, color: d.color }}>
                {d.code}
              </span>
            ))}
            <input
              className="input"
              style={{ width: 220 }}
              placeholder="Filter roll or name..."
              value={stuSearch}
              onChange={(e) => setStuSearch(e.target.value)}
            />
          </div>
        </div>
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
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
