const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const StudentSchema = new mongoose.Schema({
  registryId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  gpa: {
    type: Number,
    default: 0.0
  },
  skills: {
    type: [String],
    default: []
  },
  portfolioUrl: {
    type: String,
    trim: true,
    default: ''
  },
  resumeUrl: {
    type: String,
    trim: true,
    default: ''
  },
  resumeVerified: {
    type: Boolean,
    default: false
  },
  placementStatus: {
    type: String,
    enum: ['Available', 'Shortlisted', 'Interviewing', 'Placed'],
    default: 'Available'
  },
  computedPassword: {
    type: String,
    default: ''
  },
  password: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Deterministic password formula
function calculatePassword(registryId) {
  const cleanId = registryId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const suffix = cleanId.substring(Math.max(0, cleanId.length - 4));
  return `DevOps@${suffix || '2026'}!`;
}

// Pre-save hook to generate password and hash it
StudentSchema.pre('save', async function(next) {
  if (this.isModified('registryId')) {
    this.computedPassword = calculatePassword(this.registryId);
    // If password is not manually modified yet, initialize with hashed computed password
    if (!this.isModified('password') || this.password === '') {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.computedPassword, salt);
    }
  } else if (this.isModified('password')) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

// Method to verify password
StudentSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Student', StudentSchema);
module.exports.calculatePassword = calculatePassword;
