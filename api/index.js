import mongoose from 'mongoose';
import app from '../server/src/app.js';

let isConnected = false;

async function ensureDbConnection() {
  if (!isConnected || mongoose.connection.readyState !== 1) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('MONGODB_URI environment variable is missing in Vercel settings.');
    }
    await mongoose.connect(uri, {
      bufferCommands: false,
    });
    isConnected = true;
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin;

  // Set CORS headers immediately on every request
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  }

  // Handle preflight OPTIONS immediately
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    await ensureDbConnection();

    // Ensure Express receives the expected /api path prefix
    if (req.url && !req.url.startsWith('/api')) {
      req.url = `/api${req.url}`;
    }

    return app(req, res);
  } catch (error) {
    console.error('Serverless API error:', error);
    return res.status(500).json({
      message: 'Serverless database connection error: ' + error.message,
    });
  }
}
