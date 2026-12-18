import { useEffect, useState } from 'react';
import { Sparkles, Lock, Unlock, ArrowLeftRight, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../api';

export default function VisualSeatPlanner({ exams, onExamsChanged }) {
  const [selectedExamId, setSelectedExamId] = useState(exams[0]?._id || '');
  const [gridData, setGridData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchRoll, setSearchRoll] = useState('');
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0]._id);
    }
  }, [exams, selectedExamId]);

  useEffect(() => {
    if (selectedExamId) {
      loadGrid(selectedExamId);
    }
  }, [selectedExamId]);

  async function loadGrid(examId) {
    setLoading(true);
    setSelectedSeat(null);
    try {
      const { data } = await api.get(`/exams/${examId}/grid`);
      setGridData(data);
    } catch (err) {
      setMessage({ type: 'danger', text: err.response?.data?.error || 'Failed to load seat grid' });
    } finally {
      setLoading(false);
    }
  }

  async function handleAllocate() {
    setMessage({ type: '', text: '' });
    try {
      const { data } = await api.post(`/exams/${selectedExamId}/allocate`, {});
      setMessage({
        type: 'success',
        text: `Allocated ${data.summary.allocatedCount}/${data.summary.totalStudents} students with ${data.summary.adjacentViolations} same-department adjacent violation(s).`,
      });
      await loadGrid(selectedExamId);
      onExamsChanged();
    } catch (err) {
      setMessage({ type: 'danger', text: err.response?.data?.error || 'Allocation failed' });
    }
  }

  async function handlePublish() {
    setMessage({ type: '', text: '' });
    try {
      await api.post(`/exams/${selectedExamId}/publish`);
      setMessage({ type: 'success', text: 'Seating plan published and locked!' });
      await loadGrid(selectedExamId);
      onExamsChanged();
    } catch (err) {
      setMessage({ type: 'danger', text: err.response?.data?.error || 'Publish failed' });
    }
  }

  async function handleSeatClick(alloc, hallId, row, col, isBlocked) {
    if (isBlocked) return;
    const exam = gridData?.exam;
    if (exam?.status === 'published') {
      setMessage({ type: 'warning', text: 'This seating plan is published and locked. Swapping is disabled.' });
      return;
    }

    if (!selectedSeat) {
      if (!alloc) return; // start swap from an occupied seat
      setSelectedSeat(alloc);
      setMessage({ type: 'warning', text: `Selected ${alloc.rollNumber} (${alloc.seatLabel}). Click another seat to swap or move.` });
      return;
    }

    if (selectedSeat._id === alloc?._id) {
      setSelectedSeat(null);
      setMessage({ type: '', text: '' });
      return;
    }

    try {
      const payload = alloc
        ? { seatAId: selectedSeat._id, seatBId: alloc._id }
        : { seatAId: selectedSeat._id, targetHallId: hallId, targetRow: row, targetCol: col };

      const { data } = await api.post(`/exams/${selectedExamId}/swap`, payload);
      setSelectedSeat(null);
      setMessage({
        type: 'success',
        text: `Seat updated! Current adjacent department violations: ${data.adjacentViolations}`,
      });
      await loadGrid(selectedExamId);
      onExamsChanged();
    } catch (err) {
      setMessage({ type: 'danger', text: err.response?.data?.error || 'Swap failed' });
      setSelectedSeat(null);
    }
  }

  const exam = gridData?.exam;
  const allocations = gridData?.allocations || [];
  const isLocked = exam?.status === 'published';

  // Map allocations by hallId -> "r-c" -> alloc
  const allocMap = new Map();
  for (const a of allocations) {
    allocMap.set(`${a.hall}-${a.row}-${a.col}`, a);
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', flex: 1 }}>
            <select
              className="select"
              style={{ maxWidth: 340 }}
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
            >
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title} ({ex.date}) — {ex.status.toUpperCase()}
                </option>
              ))}
            </select>

            <div style={{ position: 'relative', minWidth: 210 }}>
              <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--muted)' }} />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder="Highlight roll no..."
                value={searchRoll}
                onChange={(e) => setSearchRoll(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              className="btn btn-primary"
              onClick={handleAllocate}
              disabled={!selectedExamId || isLocked}
            >
              <Sparkles size={16} />
              Auto-Allocate Seats
            </button>
            <button
              className="btn btn-success"
              onClick={handlePublish}
              disabled={!selectedExamId || isLocked || exam?.status === 'draft'}
            >
              {isLocked ? <Lock size={16} /> : <Unlock size={16} />}
              {isLocked ? 'Published & Locked' : 'Publish & Lock'}
            </button>
          </div>
        </div>

        {exam && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)', alignItems: 'center' }}>
            <span className={`badge ${isLocked ? 'badge-green' : exam.status === 'allocated' ? 'badge-blue' : 'badge-amber'}`}>
              Status: {exam.status.toUpperCase()}
            </span>
            <span className="badge badge-slate">
              Seated: {exam.allocationSummary?.allocatedCount || 0} / {exam.students?.length || 0}
            </span>
            <span className={`badge ${(exam.allocationSummary?.adjacentViolations || 0) === 0 ? 'badge-green' : 'badge-red'}`}>
              {(exam.allocationSummary?.adjacentViolations || 0) === 0 ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
              Adjacent Dept Violations: {exam.allocationSummary?.adjacentViolations || 0}
            </span>
            {!isLocked && (
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ArrowLeftRight size={14} /> Click any two seats to swap students
              </span>
            )}
          </div>
        )}
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {loading && <div className="card">Loading hall grids...</div>}

      {!loading && exam && (
        <div style={{ display: 'grid', gap: 20 }}>
          {exam.halls?.map((hall) => {
            const blockedSet = new Set(hall.unavailableSeats || []);
            return (
              <div key={hall._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>
                      {hall.name} ({hall.code})
                    </h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {hall.building?.name} • Floor {hall.floor} • {hall.rows}×{hall.cols} Grid (Capacity: {hall.capacity})
                    </div>
                  </div>
                  <span className="badge badge-slate">INVIGILATOR DESK FRONT</span>
                </div>

                <div
                  className="seat-grid"
                  style={{ gridTemplateColumns: `repeat(${hall.cols}, minmax(96px, 1fr))` }}
                >
                  {Array.from({ length: hall.rows }).map((_, rIdx) =>
                    Array.from({ length: hall.cols }).map((__, cIdx) => {
                      const r = rIdx + 1;
                      const c = cIdx + 1;
                      const label = `R${r}-C${c}`;
                      const isBlocked = blockedSet.has(label);
                      const alloc = allocMap.get(`${hall._id}-${r}-${c}`);
                      const isMatch =
                        searchRoll.trim() &&
                        alloc?.rollNumber?.toLowerCase().includes(searchRoll.trim().toLowerCase());
                      const isSelected = selectedSeat && alloc && selectedSeat._id === alloc._id;

                      const deptColor = alloc?.department?.color || '#3b82f6';

                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handleSeatClick(alloc, hall._id, r, c, isBlocked)}
                          className={`seat-cell ${isBlocked ? 'blocked' : ''} ${!alloc && !isBlocked ? 'empty' : ''} ${isMatch ? 'highlighted' : ''} ${isSelected ? 'selected' : ''}`}
                          style={
                            alloc
                              ? {
                                  borderColor: deptColor,
                                  backgroundColor: `${deptColor}14`,
                                }
                              : undefined
                          }
                        >
                          <div style={{ fontSize: '0.68rem', color: 'var(--muted)', marginBottom: 2 }}>{label}</div>
                          {isBlocked ? (
                            <div style={{ fontWeight: 600 }}>BLOCKED</div>
                          ) : alloc ? (
                            <>
                              <div style={{ fontWeight: 700, color: 'var(--text)' }}>{alloc.rollNumber}</div>
                              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: deptColor }}>
                                {alloc.departmentCode}
                              </div>
                            </>
                          ) : (
                            <div>Empty</div>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
