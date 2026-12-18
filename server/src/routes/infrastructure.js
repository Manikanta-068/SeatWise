const express = require('express');
const Building = require('../models/Building');
const Hall = require('../models/Hall');
const Department = require('../models/Department');
const Subject = require('../models/Subject');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Buildings
router.get('/buildings', requireAuth, async (req, res, next) => {
  try {
    const buildings = await Building.find().sort({ code: 1 });
    res.json(buildings);
  } catch (err) {
    next(err);
  }
});

router.post('/buildings', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const building = await Building.create(req.body);
    res.status(201).json(building);
  } catch (err) {
    next(err);
  }
});

router.delete('/buildings/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    await Hall.deleteMany({ building: req.params.id });
    await Building.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Halls
router.get('/halls', requireAuth, async (req, res, next) => {
  try {
    const halls = await Hall.find().populate('building').sort({ code: 1 });
    res.json(halls);
  } catch (err) {
    next(err);
  }
});

router.post('/halls', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const hall = await Hall.create(req.body);
    const populated = await hall.populate('building');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

router.delete('/halls/:id', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    await Hall.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Departments
router.get('/departments', requireAuth, async (req, res, next) => {
  try {
    const departments = await Department.find().sort({ code: 1 });
    res.json(departments);
  } catch (err) {
    next(err);
  }
});

router.post('/departments', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const dept = await Department.create(req.body);
    res.status(201).json(dept);
  } catch (err) {
    next(err);
  }
});

// Subjects
router.get('/subjects', requireAuth, async (req, res, next) => {
  try {
    const subjects = await Subject.find().populate('department').sort({ code: 1 });
    res.json(subjects);
  } catch (err) {
    next(err);
  }
});

router.post('/subjects', requireAuth, requireRole('admin', 'officer'), async (req, res, next) => {
  try {
    const subject = await Subject.create(req.body);
    const populated = await subject.populate('department');
    res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
