const express = require("express");
const { getClientStats, getClientCompletedProjects } = require("../controllers/clientController.js");
const { isAuthenticated } = require("../middlewares/isAuthenticated.js");
const router = express.Router();

router.get("/stats", isAuthenticated, getClientStats);  // ✅ added isAuthenticated

router.get("/projects/completed", isAuthenticated, getClientCompletedProjects);

module.exports = router;