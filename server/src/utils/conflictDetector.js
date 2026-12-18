const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Hall = require('../models/Hall');

/**
 * Convert "HH:mm" to minutes since midnight for reliable interval overlap checks.
 */
function toMinutes(timeStr) {
  const [h, m] = String(timeStr || '0:0').split(':').map(Number);
  return h * 60 + m;
}

/**
 * Detect timetable conflicts (overlapping exams for any of the same students or halls)
 * and capacity shortfalls before creating/updating an exam.
 * Uses MongoDB Aggregation Framework for server-side overlap analysis.
 */
async function detectExamConflicts({ date, startTime, endTime, studentIds = [], hallIds = [], excludeExamId = null }) {
  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);

  if (endMin <= startMin) {
    return {
      hasConflicts: true,
      timeValid: false,
      studentConflicts: [],
      hallConflicts: [],
      capacityIssue: null,
      message: 'End time must be after start time.',
    };
  }

  const matchStage = { date };
  if (excludeExamId && mongoose.Types.ObjectId.isValid(excludeExamId)) {
    matchStage._id = { $ne: new mongoose.Types.ObjectId(excludeExamId) };
  }

  // MongoDB Aggregation Framework to fetch same-date exams with subject & hall info
  const sameDayExams = await Exam.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: 'subjects',
        localField: 'subject',
        foreignField: '_id',
        as: 'subjectDoc',
      },
    },
    { $unwind: { path: '$subjectDoc', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        title: 1,
        date: 1,
        startTime: 1,
        endTime: 1,
        students: 1,
        halls: 1,
        subjectCode: '$subjectDoc.code',
        subjectName: '$subjectDoc.name',
      },
    },
  ]);

  const studentSet = new Set(studentIds.map(String));
  const hallSet = new Set(hallIds.map(String));

  const studentConflicts = [];
  const hallConflicts = [];

  for (const existing of sameDayExams) {
    const exStart = toMinutes(existing.startTime);
    const exEnd = toMinutes(existing.endTime);
    const overlaps = startMin < exEnd && exStart < endMin;
    if (!overlaps) continue;

    const overlappingStudents = (existing.students || []).filter((id) => studentSet.has(String(id)));
    if (overlappingStudents.length > 0) {
      studentConflicts.push({
        examId: existing._id,
        title: existing.title,
        subjectCode: existing.subjectCode,
        time: `${existing.startTime} - ${existing.endTime}`,
        overlappingStudentCount: overlappingStudents.length,
        overlappingStudentIds: overlappingStudents,
      });
    }

    const overlappingHalls = (existing.halls || []).filter((id) => hallSet.has(String(id)));
    if (overlappingHalls.length > 0) {
      hallConflicts.push({
        examId: existing._id,
        title: existing.title,
        time: `${existing.startTime} - ${existing.endTime}`,
        overlappingHallIds: overlappingHalls,
      });
    }
  }

  // Capacity check across selected halls
  let capacityIssue = null;
  let totalCapacity = 0;
  if (hallIds.length > 0) {
    const halls = await Hall.find({ _id: { $in: hallIds } });
    totalCapacity = halls.reduce((sum, h) => sum + h.capacity, 0);
    if (studentIds.length > totalCapacity) {
      capacityIssue = {
        required: studentIds.length,
        available: totalCapacity,
        shortfall: studentIds.length - totalCapacity,
      };
    }
  }

  const hasConflicts =
    studentConflicts.length > 0 || hallConflicts.length > 0 || capacityIssue !== null;

  return {
    hasConflicts,
    timeValid: true,
    totalCapacity,
    studentCount: studentIds.length,
    studentConflicts,
    hallConflicts,
    capacityIssue,
  };
}

module.exports = { detectExamConflicts, toMinutes };
