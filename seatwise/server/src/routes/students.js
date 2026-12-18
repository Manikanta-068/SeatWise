const express = require('express');
const Student = require('../models/Student');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const { department, search } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (search) {
      filter.$or = [
        { rollNumber: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }
    const students = await Student.find(filter).populate('department').sort({ rollNumber: 1 });
    res.json(students);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const student = await Student.create(req.body);
    const populated = await student.populate('department');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
