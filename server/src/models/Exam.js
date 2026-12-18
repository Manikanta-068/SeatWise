const mongoose = require('mongoose');

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true }, // HH:mm
    halls: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Hall' }],
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
    status: {
      type: String,
      enum: ['draft', 'allocated', 'published'],
      default: 'draft',
    },
    publishedAt: { type: Date, default: null },
    allocationSummary: {
      totalStudents: { type: Number, default: 0 },
      allocatedCount: { type: Number, default: 0 },
      adjacentViolations: { type: Number, default: 0 },
      warnings: { type: [String], default: [] },
    },
  },
  { timestamps: true }
);

examSchema.index({ date: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Exam', examSchema);
