const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedIfEmpty } = require('../src/seed');
const app = require('../src/app');

let server;
let baseUrl;
let officerToken;
let studentToken;
let draftExamId;

async function request(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('SeatWise API & Allocation Engine', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB();
    await seedIfEmpty();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    baseUrl = `http://localhost:${port}`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  });

  it('authenticates officer and student roles and enforces RBAC', async () => {
    const offRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'officer@seatwise.edu', password: 'Password123!' },
    });
    assert.equal(offRes.status, 200);
    assert.equal(offRes.data.user.role, 'officer');
    officerToken = offRes.data.token;

    const stuRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'student@seatwise.edu', password: 'Password123!' },
    });
    assert.equal(stuRes.status, 200);
    assert.equal(stuRes.data.user.role, 'student');
    studentToken = stuRes.data.token;

    // Student cannot access officer exam management endpoint
    const forbidden = await request('/api/exams', { token: studentToken });
    assert.equal(forbidden.status, 403);
  });

  it('public roll number lookup returns published seat allocation', async () => {
    const res = await request('/api/public/lookup/24CSE001');
    assert.equal(res.status, 200);
    assert.equal(res.data.student.rollNumber, '24CSE001');
    assert.ok(res.data.allocations.length >= 1);
    assert.ok(res.data.allocations[0].seatLabel);
  });

  it('detects timetable & capacity conflicts before creating an exam', async () => {
    const examsRes = await request('/api/exams', { token: officerToken });
    assert.equal(examsRes.status, 200);
    const publishedExam = examsRes.data.find((e) => e.status === 'published');
    draftExamId = examsRes.data.find((e) => e.status === 'draft')._id;

    // Overlapping date/time with same students & halls
    const conflictRes = await request('/api/exams/check-conflicts', {
      method: 'POST',
      token: officerToken,
      body: {
        date: publishedExam.date,
        startTime: '10:00',
        endTime: '11:30',
        studentIds: publishedExam.students,
        hallIds: publishedExam.halls.map((h) => h._id),
      },
    });
    assert.equal(conflictRes.status, 200);
    assert.equal(conflictRes.data.hasConflicts, true);
    assert.ok(conflictRes.data.studentConflicts.length > 0);
    assert.ok(conflictRes.data.hallConflicts.length > 0);
  });

  it('allocates seats with zero same-department adjacent violations, supports swap, and locks on publish', async () => {
    const allocRes = await request(`/api/exams/${draftExamId}/allocate`, {
      method: 'POST',
      token: officerToken,
      body: {},
    });
    assert.equal(allocRes.status, 200);
    assert.equal(allocRes.data.summary.adjacentViolations, 0);
    assert.equal(allocRes.data.summary.allocatedCount, 48);

    const gridRes = await request(`/api/exams/${draftExamId}/grid`, { token: officerToken });
    assert.equal(gridRes.status, 200);
    assert.equal(gridRes.data.allocations.length, 48);

    const seatA = gridRes.data.allocations[0];
    const seatB = gridRes.data.allocations[1];
    const swapRes = await request(`/api/exams/${draftExamId}/swap`, {
      method: 'POST',
      token: officerToken,
      body: { seatAId: seatA._id, seatBId: seatB._id },
    });
    assert.equal(swapRes.status, 200);
    assert.equal(swapRes.data.swapped, true);

    // Publish and verify lock
    const pubRes = await request(`/api/exams/${draftExamId}/publish`, {
      method: 'POST',
      token: officerToken,
    });
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.data.exam.status, 'published');

    const lockedSwap = await request(`/api/exams/${draftExamId}/swap`, {
      method: 'POST',
      token: officerToken,
      body: { seatAId: seatA._id, seatBId: seatB._id },
    });
    assert.equal(lockedSwap.status, 423);
  });

  it('returns student timetable and hall ticket data for authenticated student', async () => {
    const res = await request('/api/student-portal/my-exams', { token: studentToken });
    assert.equal(res.status, 200);
    assert.equal(res.data.student.rollNumber, '24CSE001');
    assert.ok(res.data.exams.length >= 2);
  });
});
