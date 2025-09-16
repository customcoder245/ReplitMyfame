// Main server entry point for ads system
import express from "express";
import cors from "cors";
import { registerRoutes } from "./routes";

const app = express();
const port = process.env.PORT || 3001;

// Enable CORS for React Native web development
app.use(cors({
  origin: true, // Allow all origins for development
  credentials: true,
  methods: ["GET", "PUT", "POST", "DELETE", "OPTIONS"],
  allowedHeaders: ["Origin", "X-Requested-With", "Content-Type", "Accept", "Authorization", "Cache-Control", "Pragma"]
}));

// Enable JSON parsing
app.use(express.json());

// Register all API routes and start server
let server: any;

try {
  server = registerRoutes(app);

  // Add health check endpoint
  app.get('/health', (req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Start server
  server.listen(port, () => {
    console.log(`🚀 Ads API server running on port ${port}`);
    console.log(`📝 Available endpoints:`);
    console.log(`   GET /health - Health check`);
    console.log(`   POST /api/register - User registration`);
    console.log(`   POST /api/login - User login`);
    console.log(`   GET /api/categories - Get categories`);
    console.log(`   GET /api/ads - Get public ads`);
    console.log(`   POST /api/ads - Create new ad (auth required)`);
    console.log(`   GET /api/my-ads - Get user's ads (auth required)`);
    console.log(`   GET /api/admin/ads/pending - Admin: pending ads`);
  });
} catch (error) {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

export default server;