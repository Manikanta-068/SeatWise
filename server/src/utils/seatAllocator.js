/**
 * Automated Seat Allocation Engine with Department/Branch Separation.
 *
 * Rule: No two students from the same department may sit adjacent to each other
 * horizontally (left/right) or vertically (front/back) in the same hall.
 */

function isSameDeptAdjacent(grid, r, c, deptId) {
  const neighbors = [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of neighbors) {
    if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length) {
      const cell = grid[nr][nc];
      if (cell && String(cell.departmentId) === String(deptId)) {
        return true;
      }
    }
  }
  return false;
}

function countAdjacentViolations(allocations, hallsMap) {
  let violations = 0;
  const byHall = new Map();

  for (const a of allocations) {
    const hallId = String(a.hall);
    if (!byHall.has(hallId)) byHall.set(hallId, []);
    byHall.get(hallId).push(a);
  }

  for (const [hallId, items] of byHall.entries()) {
    const hall = hallsMap.get(hallId);
    if (!hall) continue;
    const grid = Array.from({ length: hall.rows }, () => Array(hall.cols).fill(null));
    for (const item of items) {
      if (item.row >= 1 && item.row <= hall.rows && item.col >= 1 && item.col <= hall.cols) {
        grid[item.row - 1][item.col - 1] = { departmentId: item.department };
      }
    }
    for (let r = 0; r < hall.rows; r++) {
      for (let c = 0; c < hall.cols; c++) {
        const cur = grid[r][c];
        if (!cur) continue;
        // Count right and down pairs so each adjacent pair is counted once
        if (c + 1 < hall.cols && grid[r][c + 1] && String(grid[r][c + 1].departmentId) === String(cur.departmentId)) {
          violations++;
        }
        if (r + 1 < hall.rows && grid[r + 1][c] && String(grid[r + 1][c].departmentId) === String(cur.departmentId)) {
          violations++;
        }
      }
    }
  }

  return violations;
}

/**
 * Allocate students across halls while enforcing branch separation.
 * @param {Array} students - populated with department {_id, code}
 * @param {Array} halls - Hall documents with rows, cols, unavailableSeats
 */
function allocateSeats({ students, halls }) {
  const warnings = [];
  const totalCapacity = halls.reduce((sum, h) => sum + (h.rows * h.cols - (h.unavailableSeats?.length || 0)), 0);

  if (students.length > totalCapacity) {
    warnings.push(
      `Insufficient capacity: ${students.length} students require seats, but selected halls only have ${totalCapacity} available seats.`
    );
  }

  // Group students by department and sort each group by rollNumber
  const deptQueues = new Map();
  for (const s of students) {
    const deptId = String(s.department._id || s.department);
    const deptCode = s.department.code || 'GEN';
    if (!deptQueues.has(deptId)) {
      deptQueues.set(deptId, { deptId, deptCode, queue: [] });
    }
    deptQueues.get(deptId).queue.push(s);
  }

  for (const entry of deptQueues.values()) {
    entry.queue.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
  }

  const allocations = [];
  let unseatedCount = 0;

  // Fill halls in checkerboard-friendly order, always picking the largest remaining valid department
  for (const hall of halls) {
    const blocked = new Set(hall.unavailableSeats || []);
    const grid = Array.from({ length: hall.rows }, () => Array(hall.cols).fill(null));

    // Order seats: checkerboard parity 0 first, then parity 1, so departments interleave naturally
    const seatCoords = [];
    for (let parity = 0; parity < 2; parity++) {
      for (let r = 0; r < hall.rows; r++) {
        for (let c = 0; c < hall.cols; c++) {
          if ((r + c) % 2 !== parity) continue;
          const label = `R${r + 1}-C${c + 1}`;
          if (!blocked.has(label)) {
            seatCoords.push({ r, c, label });
          }
        }
      }
    }

    for (const { r, c, label } of seatCoords) {
      // Sort departments by remaining student count descending
      const availableDepts = Array.from(deptQueues.values())
        .filter((d) => d.queue.length > 0)
        .sort((a, b) => b.queue.length - a.queue.length);

      if (availableDepts.length === 0) break;

      // Pick first department with no adjacent same-department neighbor
      let chosen = availableDepts.find((d) => !isSameDeptAdjacent(grid, r, c, d.deptId));

      // Fallback only if strict separation is mathematically impossible for this seat
      if (!chosen) {
        chosen = availableDepts[0];
      }

      const student = chosen.queue.shift();
      grid[r][c] = { departmentId: chosen.deptId };

      allocations.push({
        hall: hall._id,
        row: r + 1,
        col: c + 1,
        seatLabel: label,
        student: student._id,
        rollNumber: student.rollNumber,
        department: chosen.deptId,
        departmentCode: chosen.deptCode,
      });
    }
  }

  for (const entry of deptQueues.values()) {
    unseatedCount += entry.queue.length;
  }

  if (unseatedCount > 0) {
    warnings.push(`${unseatedCount} student(s) could not be seated due to capacity limits.`);
  }

  const hallsMap = new Map(halls.map((h) => [String(h._id), h]));
  const adjacentViolations = countAdjacentViolations(allocations, hallsMap);
  if (adjacentViolations > 0) {
    warnings.push(
      `${adjacentViolations} adjacent same-department pair(s) occurred because one department exceeded half the hall capacity.`
    );
  }

  return {
    allocations,
    summary: {
      totalStudents: students.length,
      allocatedCount: allocations.length,
      adjacentViolations,
      warnings,
    },
  };
}

module.exports = { allocateSeats, countAdjacentViolations };
