const express = require('express');
const Exam = require('../models/Exam');
const Hall = require('../models/Hall');
const Student = require('../models/Student');
const SeatAllocation = require('../models/SeatAllocation');
const { requireAuth, requireRole } = require('../middleware/auth');
const { detectExamConflicts } = require('../utils/conflictDetector');
const { allocateSeats, countAdjacentViolations } = require('../utils/seatAllocator');

const router = express.Router();

router.get('/', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const exams = await Exam.find()
      .populate({ path: 'subject', populate: { path: 'department' } })
      .populate({ path: 'halls', populate: { path: 'building' } })
      .sort({ date: 1, startTime: 1 });
    res.json(exams);
  } catch (err) {
    next(err);
  }
});

router.post('/check-conflicts', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const report = await detectExamConflicts(req.body);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const { title, subject, date, startTime, endTime, halls = [], students = [], force = false } = req.body;
    const report = await detectExamConflicts({
      date,
      startTime,
      endTime,
      studentIds: students,
      hallIds: halls,
    });

    if (!report.timeValid) {
      return res.status(400).json({ error: report.message, conflicts: report });
    }

    if (report.hasConflicts && !force) {
      return res.status(409).json({
        error: 'Timetable or capacity conflicts detected',
        conflicts: report,
      });
    }

    const exam = await Exam.create({
      title,
      subject,
      date,
      startTime,
      endTime,
      halls,
      students,
      status: 'draft',
    });

    const populated = await Exam.findById(exam._id)
      .populate({ path: 'subject', populate: { path: 'department' } })
      .populate({ path: 'halls', populate: { path: 'building' } });

    res.status(201).json({ exam: populated, conflicts: report });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/allocate', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (exam.status === 'published') {
      return res.status(423).json({ error: 'Exam seating plan is published and locked' });
    }

    const hallIds = req.body.halls?.length ? req.body.halls : exam.halls;
    if (req.body.halls?.length) exam.halls = req.body.halls;

    const halls = await Hall.find({ _id: { $in: hallIds } }).sort({ code: 1 });
    const students = await Student.find({ _id: { $in: exam.students } }).populate('department');

    const { allocations, summary } = allocateSeats({ students, halls });

    await SeatAllocation.deleteMany({ exam: exam._id });
    if (allocations.length > 0) {
      await SeatAllocation.insertMany(allocations.map((a) => ({ ...a, exam: exam._id })));
    }

    exam.status = 'allocated';
    exam.allocationSummary = summary;
    await exam.save();

    res.json({ exam, summary });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/grid', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate({ path: 'subject', populate: { path: 'department' } })
      .populate({ path: 'halls', populate: { path: 'building' } });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const allocations = await SeatAllocation.find({ exam: exam._id })
      .populate('student')
      .populate('department');

    res.json({ exam, allocations });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/swap', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (exam.status === 'published') {
      return res.status(423).json({ error: 'Cannot swap seats: seating plan is published and locked' });
    }

    const { seatAId, seatBId, targetHallId, targetRow, targetCol } = req.body;
    const seatA = await SeatAllocation.findOne({ _id: seatAId, exam: exam._id });
    if (!seatA) return res.status(404).json({ error: 'Source seat not found' });

    if (seatBId) {
      const seatB = await SeatAllocation.findOne({ _id: seatBId, exam: exam._id });
      if (!seatB) return res.status(404).json({ error: 'Target seat not found' });

      // Swap student details between the two allocated seats
      const temp = {
        student: seatA.student,
        rollNumber: seatA.rollNumber,
        department: seatA.department,
        departmentCode: seatA.departmentCode,
      };

      seatA.student = seatB.student;
      seatA.rollNumber = seatB.rollNumber;
      seatA.department = seatB.department;
      seatA.departmentCode = seatB.departmentCode;

      seatB.student = temp.student;
      seatB.rollNumber = temp.rollNumber;
      seatB.department = temp.department;
      seatB.departmentCode = temp.departmentCode;

      await seatA.save();
      await seatB.save();
    } else if (targetHallId && targetRow && targetCol) {
      // Move seatA to an empty seat
      const occupied = await SeatAllocation.findOne({
        exam: exam._id,
        hall: targetHallId,
        row: targetRow,
        col: targetCol,
      });
      if (occupied) {
        return res.status(409).json({ error: 'Target seat is already occupied' });
      }
      seatA.hall = targetHallId;
      seatA.row = targetRow;
      seatA.col = targetCol;
      seatA.seatLabel = `R${targetRow}-C${targetCol}`;
      await seatA.save();
    } else {
      return res.status(400).json({ error: 'Provide seatBId or targetHallId/targetRow/targetCol' });
    }

    // Recompute adjacent violations
    const halls = await Hall.find({ _id: { $in: exam.halls } });
    const hallsMap = new Map(halls.map((h) => [String(h._id), h]));
    const allAllocations = await SeatAllocation.find({ exam: exam._id });
    const violations = countAdjacentViolations(allAllocations, hallsMap);
    exam.allocationSummary.adjacentViolations = violations;
    await exam.save();

    res.json({ swapped: true, adjacentViolations: violations });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/publish', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (exam.status === 'draft') {
      return res.status(400).json({ error: 'Please run seat allocation before publishing' });
    }
    exam.status = 'published';
    exam.publishedAt = new Date();
    await exam.save();
    res.json({ exam });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
