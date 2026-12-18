const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    color: { type: String, default: '#3b82f6' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);
