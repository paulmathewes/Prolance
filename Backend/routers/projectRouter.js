const express = require("express");
const router = express.Router();

const { isAuthenticated } = require("../middlewares/isAuthenticated");

const {
  createProjectController,
  getMyProjectsController,
  deleteProjectController,
  getProjectDetailsController,
  editProjectController,
  getProjectsByFiltersController,
  getMyProposalsController,
  getFreelancerActiveProjects,
  getFreelancerCompletedProjects,
  createProposalController,
  getProjectProposalsController,
  acceptProposalController,
  rejectProposalController,
  getAllClientProposalsController
} = require("../controllers/projectController");
const { createPaymentIntent } = require("../controllers/paymentController");
const { getClientCompletedProjects } = require("../controllers/clientController");
// ================== PROJECT ROUTES ==================

router.post("/projects/create", isAuthenticated, createProjectController);

// ✅ IMPORTANT: specific freelancer routes FIRST
router.get("/freelancer/projects/active", isAuthenticated, getFreelancerActiveProjects);
router.get("/freelancer/projects/completed", isAuthenticated, getFreelancerCompletedProjects);

// general project routes
router.get("/projects", isAuthenticated, getMyProjectsController);

router.route("/projects/:id")
  .get(isAuthenticated, getProjectDetailsController)
  .delete(isAuthenticated, deleteProjectController);

router.patch("/edit-project/:id", isAuthenticated, editProjectController);


// ================== BROWSE ==================

router.get("/browse-projects", isAuthenticated, getProjectsByFiltersController);


// ================== PROPOSALS ==================

router.post("/proposals/create", isAuthenticated, createProposalController);

router.get("/proposals/project/:projectId", isAuthenticated, getProjectProposalsController);

router.get("/proposals/all", isAuthenticated, getAllClientProposalsController);

router.patch("/proposals/accept/:id", isAuthenticated, acceptProposalController);

router.patch("/proposals/reject/:id", isAuthenticated, rejectProposalController);


// ================== FREELANCER ==================

router.get("/freelancer/my-proposals", isAuthenticated, getMyProposalsController);
router.post("/workspace/:projectId/payment/intent", isAuthenticated, createPaymentIntent);

router.get(
  "/client/projects/completed",
  isAuthenticated,
  getClientCompletedProjects
);
module.exports = router;