const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { allocateSeats, countAdjacentViolations } = require('../src/utils/seatAllocator');
const { toMinutes } = require('../src/utils/conflictDetector');

describe('SeatWise Allocation & Conflict Utilities', () => {
  it('allocates balanced departments with zero adjacent same-department violations', () => {
    const depts = [
      { _id: 'd1', code: 'CSE' },
      { _id: 'd2', code: 'ECE' },
      { _id: 'd3', code: 'ME' },
      { _id: 'd4', code: 'CE' },
    ];

    const students = [];
    depts.forEach((dept) => {
      for (let i = 1; i <= 12; i++) {
        students.push({
          _id: `${dept.code}-${i}`,
          rollNumber: `24${dept.code}${String(i).padStart(3, '0')}`,
          department: dept,
        });
      }
    });

    const halls = [
      { _id: 'h1', rows: 5, cols: 6, unavailableSeats: ['R1-C1'] },
      { _id: 'h2', rows: 5, cols: 6, unavailableSeats: [] },
    ];

    const { allocations, summary } = allocateSeats({ students, halls });
    assert.equal(summary.totalStudents, 48);
    assert.equal(summary.allocatedCount, 48);
    assert.equal(summary.adjacentViolations, 0);
    assert.ok(!allocations.some((a) => String(a.hall) === 'h1' && a.seatLabel === 'R1-C1'));

    const hallsMap = new Map(halls.map((h) => [String(h._id), h]));
    assert.equal(countAdjacentViolations(allocations, hallsMap), 0);
  });

  it('reports insufficient capacity warnings when students exceed hall seats', () => {
    const dept = { _id: 'd1', code: 'CSE' };
    const students = Array.from({ length: 10 }, (_, i) => ({
      _id: `s-${i}`,
      rollNumber: `24CSE00${i}`,
      department: dept,
    }));
    const halls = [{ _id: 'h1', rows: 2, cols: 3, unavailableSeats: [] }];

    const { allocations, summary } = allocateSeats({ students, halls });
    assert.equal(allocations.length, 6);
    assert.ok(summary.warnings.some((w) => w.includes('Insufficient capacity')));
  });

  it('parses HH:mm strings to minutes accurately', () => {
    assert.equal(toMinutes('09:30'), 570);
    assert.equal(toMinutes('12:30'), 750);
  });
});
