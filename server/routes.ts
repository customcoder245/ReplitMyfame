// API routes for ads system
// Reference: javascript_object_storage integration and javascript_auth_all_persistance integration

import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { setupAuth, isAuthenticated, isAdmin } from "./auth";
import { storage } from "./storage";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";

export function registerRoutes(app: Express): Server {
  // Setup authentication middleware
  setupAuth(app);

  // Enable JSON parsing
  app.use(express.json());

  // User session endpoints
  // Get current user session (expected by frontend)
  app.get("/api/user", async (req, res) => {
    try {
      if (req.isAuthenticated() && req.user) {
        const user = req.user!;
        const userData = {
          id: user.id,
          username: user.username,
          email: user.email,
          isAdmin: user.isAdmin,
          isTrusted: user.isTrusted,
          createdAt: user.createdAt
        };
        res.json(userData);
      } else {
        res.status(401).json({ error: "Not authenticated" });
      }
    } catch (error) {
      console.error("User session check error:", error);
      res.status(500).json({ error: "Failed to check user session" });
    }
  });

  // Logout endpoint (expected by frontend)
  app.post("/api/logout", async (req, res) => {
    try {
      req.logout((err) => {
        if (err) {
          console.error("Logout error:", err);
          return res.status(500).json({ error: "Failed to logout" });
        }
        req.session.destroy((err) => {
          if (err) {
            console.error("Session destroy error:", err);
            return res.status(500).json({ error: "Failed to destroy session" });
          }
          res.clearCookie('connect.sid');
          res.json({ message: "Logged out successfully" });
        });
      });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ error: "Failed to logout" });
    }
  });

  // Categories endpoints
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Create category (admin only)
  app.post("/api/categories", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { name, description } = req.body;
      if (!name) {
        return res.status(400).json({ error: "Category name is required" });
      }

      const category = await storage.createCategory({ name, description });
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  // Ads endpoints
  
  // Get public ads (approved and not expired)
  app.get("/api/ads", async (req, res) => {
    try {
      const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
      const ads = await storage.getPublicAds(categoryId);
      res.json(ads);
    } catch (error) {
      console.error("Error fetching public ads:", error);
      res.status(500).json({ error: "Failed to fetch ads" });
    }
  });

  // Get ad by ID (public endpoint)
  app.get("/api/ads/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ad = await storage.getAdById(id);
      
      if (!ad) {
        return res.status(404).json({ error: "Ad not found" });
      }

      // Only show approved ads to non-owners/non-admins
      const currentUser = req.user as Express.User | undefined;
      if (ad.status !== "approved" && (!req.isAuthenticated() || 
          (currentUser!.id !== ad.userId && !currentUser!.isAdmin))) {
        return res.status(404).json({ error: "Ad not found" });
      }

      res.json(ad);
    } catch (error) {
      console.error("Error fetching ad:", error);
      res.status(500).json({ error: "Failed to fetch ad" });
    }
  });

  // Create new ad (authenticated users only)
  app.post("/api/ads", isAuthenticated, async (req, res) => {
    try {
      const { title, description, price, contactInfo, categoryId, mediaUrls } = req.body;
      
      // Validate required fields
      if (!title || !description || !price || !contactInfo || !categoryId) {
        return res.status(400).json({ 
          error: "Title, description, price, contact info, and category are required" 
        });
      }

      // Validate category exists
      const category = await storage.getCategoryById(categoryId);
      if (!category) {
        return res.status(400).json({ error: "Invalid category" });
      }

      // Create ad with pending status (or approved if user is trusted)
      const currentUser = req.user as Express.User;
      const status = currentUser.isTrusted ? "approved" : "pending";
      
      const ad = await storage.createAd({
        title,
        description,
        price,
        contactInfo,
        categoryId,
        userId: currentUser.id,
        mediaUrls: mediaUrls ? JSON.stringify(mediaUrls) : null,
        status,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      });

      res.status(201).json(ad);
    } catch (error) {
      console.error("Error creating ad:", error);
      res.status(500).json({ error: "Failed to create ad" });
    }
  });

  // Get user's own ads
  app.get("/api/my-ads", isAuthenticated, async (req, res) => {
    try {
      const currentUser = req.user as Express.User;
      const ads = await storage.getAdsByUser(currentUser.id);
      res.json(ads);
    } catch (error) {
      console.error("Error fetching user ads:", error);
      res.status(500).json({ error: "Failed to fetch your ads" });
    }
  });

  // Update ad (owner only)
  app.put("/api/ads/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ad = await storage.getAdById(id);
      
      if (!ad) {
        return res.status(404).json({ error: "Ad not found" });
      }

      // Only owner can update (except admins)
      if (ad.userId !== req.user!.id && !req.user!.isAdmin) {
        return res.status(403).json({ error: "Permission denied" });
      }

      const { title, description, price, contactInfo, categoryId, mediaUrls } = req.body;
      
      const updateData: any = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = price;
      if (contactInfo !== undefined) updateData.contactInfo = contactInfo;
      if (categoryId !== undefined) updateData.categoryId = categoryId;
      if (mediaUrls !== undefined) updateData.mediaUrls = JSON.stringify(mediaUrls);

      // If content is updated, reset to pending unless user is trusted
      if ((title || description || price) && !req.user!.isTrusted && !req.user!.isAdmin) {
        updateData.status = "pending";
      }

      const updatedAd = await storage.updateAd(id, updateData);
      res.json(updatedAd);
    } catch (error) {
      console.error("Error updating ad:", error);
      res.status(500).json({ error: "Failed to update ad" });
    }
  });

  // Delete ad (owner only)
  app.delete("/api/ads/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ad = await storage.getAdById(id);
      
      if (!ad) {
        return res.status(404).json({ error: "Ad not found" });
      }

      // Only owner can delete (except admins)
      if (ad.userId !== req.user!.id && !req.user!.isAdmin) {
        return res.status(403).json({ error: "Permission denied" });
      }

      await storage.deleteAd(id);
      res.json({ message: "Ad deleted successfully" });
    } catch (error) {
      console.error("Error deleting ad:", error);
      res.status(500).json({ error: "Failed to delete ad" });
    }
  });

  // Admin endpoints
  
  // Get ads pending approval (admin only)
  app.get("/api/admin/ads/pending", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const ads = await storage.getAdsByStatus("pending");
      res.json(ads);
    } catch (error) {
      console.error("Error fetching pending ads:", error);
      res.status(500).json({ error: "Failed to fetch pending ads" });
    }
  });

  // Approve/reject ad (admin only)
  app.put("/api/admin/ads/:id/status", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, rejectionReason } = req.body;
      
      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
      }

      if (status === "rejected" && !rejectionReason) {
        return res.status(400).json({ error: "Rejection reason is required" });
      }

      await storage.updateAdStatus(id, status, rejectionReason);
      res.json({ message: `Ad ${status} successfully` });
    } catch (error) {
      console.error("Error updating ad status:", error);
      res.status(500).json({ error: "Failed to update ad status" });
    }
  });

  // Approve ad (admin only) - convenience endpoint for AdminDashboard
  app.post("/api/admin/ads/:id/approve", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.updateAdStatus(id, "approved");
      res.json({ message: "Ad approved successfully" });
    } catch (error) {
      console.error("Error approving ad:", error);
      res.status(500).json({ error: "Failed to approve ad" });
    }
  });

  // Reject ad (admin only) - convenience endpoint for AdminDashboard
  app.post("/api/admin/ads/:id/reject", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.updateAdStatus(id, "rejected");
      res.json({ message: "Ad rejected successfully" });
    } catch (error) {
      console.error("Error rejecting ad:", error);
      res.status(500).json({ error: "Failed to reject ad" });
    }
  });

  // Make user trusted (admin only)
  app.put("/api/admin/users/:id/trusted", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { isTrusted } = req.body;
      
      await storage.updateUserTrustedStatus(id, isTrusted);
      res.json({ message: `User trust status updated` });
    } catch (error) {
      console.error("Error updating user trust status:", error);
      res.status(500).json({ error: "Failed to update user trust status" });
    }
  });

  // Object storage endpoints for file uploads

  // Get upload URL for ad media (authenticated users only)
  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Serve uploaded files (with ACL check for private files)
  app.get(/^\/objects\/(.+)$/, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const suffix = req.params[0] as string; // the captured rest-of-path
      const objectPath = `/objects/${suffix}`;
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Check if user can access this file
      const userId = req.isAuthenticated() ? req.user!.id.toString() : undefined;
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId,
        requestedPermission: ObjectPermission.READ,
      });
      
      if (!canAccess) {
        return res.status(403).json({ error: "Access denied" });
      }

      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving file:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found" });
      }
      res.status(500).json({ error: "Failed to serve file" });
    }
  });

  // Update uploaded file ACL after upload
  app.put("/api/ad-media", isAuthenticated, async (req, res) => {
    try {
      const { mediaURL } = req.body;
      if (!mediaURL) {
        return res.status(400).json({ error: "mediaURL is required" });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        mediaURL,
        {
          owner: req.user!.id.toString(),
          visibility: "public", // Ad media should be publicly viewable
        }
      );

      res.json({ objectPath });
    } catch (error) {
      console.error("Error setting media ACL:", error);
      res.status(500).json({ error: "Failed to process media" });
    }
  });

  // Serve public assets
  app.get(/^\/public-objects\/(.+)$/, async (req, res) => {
    try {
      const filePath = req.params[0] as string;
      const objectStorageService = new ObjectStorageService();
      const file = await objectStorageService.searchPublicObject(filePath);
      
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error serving public file:", error);
      res.status(500).json({ error: "Failed to serve file" });
    }
  });

  // Utility endpoint to expire old ads (can be called by cron job)
  app.post("/api/admin/expire-ads", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.expireOldAds();
      res.json({ message: "Old ads expired successfully" });
    } catch (error) {
      console.error("Error expiring ads:", error);
      res.status(500).json({ error: "Failed to expire ads" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}