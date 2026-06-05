const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // Adjust for specific production domains
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Initialize Database Flag
app.set('useInMemoryDb', true);

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/placement_portal')
  .then(() => {
    console.log('Successfully connected to MongoDB database.');
    app.set('useInMemoryDb', false);
  })
  .catch(err => {
    console.error('===============================================================');
    console.error('WARNING: MongoDB connection failed!');
    console.error(`Error details: ${err.message}`);
    console.error('The server will start using IN-MEMORY FALLBACK DATABASE mode.');
    console.error('Data will persist inside the server process memory sandbox only.');
    console.error('===============================================================');
    app.set('useInMemoryDb', true);
  });

// Mount Routes
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    databaseMode: app.get('useInMemoryDb') ? 'InMemory (Sandbox)' : 'MongoDB (Persistent)',
    uptime: process.uptime()
  });
});

app.listen(PORT, () => {
  console.log(`Backend server is running on port ${PORT}`);
  console.log(`API Health: http://localhost:${PORT}/health`);
});
