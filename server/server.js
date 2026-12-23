// server.js — SmartMess API entry point

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { testConnection } = require('./config/db');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
if(process.env.DEMO_TEST!=='1') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/health', (req, res) => res.json({ success: true, message: 'SmartMess API is running.' }));

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    if(!process.env.JWT_SECRET) throw Error('Set JWT_SECRET');
    await testConnection();
    app.listen(PORT, () => console.log(`[server] SmartMess API listening on port ${PORT}`));
  } catch (err) {
    console.error('[server] Failed to start — could not connect to MySQL:', err.message);
    process.exit(1);
  }
}

module.exports = app;
if(require.main === module) start();
