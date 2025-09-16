// Main server entry point for ads system
import express from "express";
import { registerRoutes } from "./routes";

const app = express();
const port = process.env.PORT || 3001;

// Enable JSON parsing
app.use(express.json());

// CORS for React Native web development
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Origin,X-Requested-With,Content-Type,Accept,Authorization,Cache-Control,Pragma");
  
  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Register all API routes
const server = registerRoutes(app);

// Start server
server.listen(port, () => {
  console.log(`🚀 Ads API server running on port ${port}`);
  console.log(`📝 Available endpoints:`);
  console.log(`   POST /api/register - User registration`);
  console.log(`   POST /api/login - User login`);
  console.log(`   GET /api/categories - Get categories`);
  console.log(`   GET /api/ads - Get public ads`);
  console.log(`   POST /api/ads - Create new ad (auth required)`);
  console.log(`   GET /api/my-ads - Get user's ads (auth required)`);
  console.log(`   GET /api/admin/ads/pending - Admin: pending ads`);
});

export default server;