const express = require('express');
const Student = require('../models/Student');
const SeatAllocation = require('../models/SeatAllocation');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/my-exams', requireAuth, requireRole('student', 'admin', 'officer'), async (req, res, next) => {
  try {
    const roll = req.query.rollNumber?.toUpperCase().trim() || req.user.rollNumber;
    if (!roll) {
      return res.status(400).json({ error: 'No roll number linked to this account' });
    }

    const student = await Student.findOne({ rollNumber: roll }).populate('department');
    if (!student) {
      return res.status(404).json({ error: 'Student profile not found' });
    }

    const allocations = await SeatAllocation.find({ student: student._id })
      .populate({
        path: 'exam',
        match: { status: 'published' },
        populate: { path: 'subject' },
      })
      .populate({ path: 'hall', populate: { path: 'building' } });

    const published = allocations
      .filter((a) => a.exam !== null)
      .sort((a, b) => a.exam.date.localeCompare(b.exam.date));

    res.json({
      student,
      exams: published.map((a) => ({
        examId: a.exam._id,
        title: a.exam.title,
        subject: a.exam.subject,
        date: a.exam.date,
        startTime: a.exam.startTime,
        endTime: a.exam.endTime,
        hall: a.hall,
        seatLabel: a.seatLabel,
        row: a.row,
        col: a.col,
      })),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
