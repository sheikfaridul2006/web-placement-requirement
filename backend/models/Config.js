const mongoose = require('mongoose');

const ConfigSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global_settings',
    unique: true
  },
  spreadsheetId: {
    type: String,
    default: ''
  },
  serviceAccountEmail: {
    type: String,
    default: ''
  },
  privateKey: {
    type: String,
    default: ''
  },
  sheetSyncEnabled: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Config', ConfigSchema);
