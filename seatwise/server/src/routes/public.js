const express = require('express');
const SeatAllocation = require('../models/SeatAllocation');
const Student = require('../models/Student');

const router = express.Router();

/**
 * Public roll-number seat lookup (only returns published exam allocations).
 */
router.get('/lookup/:rollNumber', async (req, res, next) => {
  try {
    const roll = req.params.rollNumber.toUpperCase().trim();
    const student = await Student.findOne({ rollNumber: roll }).populate('department');
    if (!student) {
      return res.status(404).json({ error: `No student found with roll number ${roll}` });
    }

    const allocations = await SeatAllocation.find({ rollNumber: roll })
      .populate({
        path: 'exam',
        match: { status: 'published' },
        populate: { path: 'subject' },
      })
      .populate({ path: 'hall', populate: { path: 'building' } });

    const published = allocations.filter((a) => a.exam !== null);

    res.json({
      student: {
        name: student.name,
        rollNumber: student.rollNumber,
        department: student.department,
        semester: student.semester,
      },
      allocations: published.map((a) => ({
        examId: a.exam._id,
        examTitle: a.exam.title,
        subject: a.exam.subject,
        date: a.exam.date,
        startTime: a.exam.startTime,
        endTime: a.exam.endTime,
        hallName: a.hall.name,
        hallCode: a.hall.code,
        floor: a.hall.floor,
        buildingName: a.hall.building?.name,
        buildingCode: a.hall.building?.code,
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
