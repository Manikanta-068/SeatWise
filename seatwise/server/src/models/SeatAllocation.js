const mongoose = require('mongoose');

const seatAllocationSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    hall: { type: mongoose.Schema.Types.ObjectId, ref: 'Hall', required: true },
    row: { type: Number, required: true, min: 1 },
    col: { type: Number, required: true, min: 1 },
    seatLabel: { type: String, required: true }, // e.g., R1-C2
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    rollNumber: { type: String, required: true, uppercase: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
    departmentCode: { type: String, required: true, uppercase: true },
  },
  { timestamps: true }
);

seatAllocationSchema.index({ exam: 1, hall: 1, row: 1, col: 1 }, { unique: true });
seatAllocationSchema.index({ exam: 1, student: 1 }, { unique: true });
seatAllocationSchema.index({ rollNumber: 1 });

module.exports = mongoose.model('SeatAllocation', seatAllocationSchema);
