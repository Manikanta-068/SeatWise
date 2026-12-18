const mongoose = require('mongoose');

const hallSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    building: { type: mongoose.Schema.Types.ObjectId, ref: 'Building', required: true },
    floor: { type: Number, required: true, min: 0, default: 1 },
    rows: { type: Number, required: true, min: 1, max: 30 },
    cols: { type: Number, required: true, min: 1, max: 30 },
    unavailableSeats: {
      type: [String], // e.g. ["R1-C1"]
      default: [],
    },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

hallSchema.virtual('capacity').get(function () {
  return this.rows * this.cols - (this.unavailableSeats ? this.unavailableSeats.length : 0);
});

module.exports = mongoose.model('Hall', hallSchema);
