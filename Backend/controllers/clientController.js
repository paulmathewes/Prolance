const Project = require("../models/projectModel");
const Proposal = require("../models/proposalModel");
const catchAsync = require("../middlewares/catchAsync.js");
const mongoose = require("mongoose");

exports.getClientStats = catchAsync(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.userId);

  const projects = await Project.find({ client: userId }).sort({ updatedAt: -1 });

  const proposals = await Proposal.find({
    project: { $in: projects.map(p => p._id) }
  }).sort({ createdAt: -1 });

  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth   = new Date(now.getFullYear(), now.getMonth(), 0);

  const activeStatuses = ["open", "proposal-selected", "in-progress", "submitted"];

  const activeProjects    = projects.filter(p => activeStatuses.includes(p.status)).length;
  const completedProjects = projects.filter(p => p.status === "completed").length;

  const totalSpent = projects
    .filter(p => p.paymentStatus === "paid")
    .reduce((sum, p) => sum + (p.budget || 0), 0);

  const thisMonthSpent = projects
    .filter(p => p.paymentStatus === "paid" && new Date(p.updatedAt) >= startOfThisMonth)
    .reduce((sum, p) => sum + (p.budget || 0), 0);

  const lastMonthSpent = projects
    .filter(p =>
      p.paymentStatus === "paid" &&
      new Date(p.updatedAt) >= startOfLastMonth &&
      new Date(p.updatedAt) <= endOfLastMonth
    )
    .reduce((sum, p) => sum + (p.budget || 0), 0);

  const pendingPayments = projects
    .filter(p => activeStatuses.includes(p.status) && p.paymentStatus !== "paid")
    .reduce((sum, p) => sum + (p.budget || 0), 0);

  const totalProposals = proposals.length;

  const activity = [];
  projects.slice(0, 5).forEach(p => {
    activity.push({
      type: p.status,
      message: p.status === "completed"
        ? `✅ Project "${p.title}" completed`
        : `🚧 Project "${p.title}" is ${p.status}`,
      date: p.updatedAt
    });
  });
  proposals.slice(0, 3).forEach(pr => {
    activity.push({ type: "proposal", message: "📩 New proposal received", date: pr.createdAt });
  });
  projects.filter(p => p.paymentStatus === "paid").slice(0, 2).forEach(p => {
    activity.push({ type: "payment", message: `💰 Payment completed for "${p.title}"`, date: p.updatedAt });
  });
  activity.sort((a, b) => new Date(b.date) - new Date(a.date));

  res.status(200).json({
    totalSpent,
    thisMonthSpent,
    lastMonthSpent,
    pendingPayments,
    activeProjects,
    completedProjects,
    totalProposals,
    recentActivity: activity
  });
});
exports.getClientCompletedProjects = catchAsync(async (req, res) => {
  const userId = req.userId;

  const completedProjects = await Project.find({
    client: userId,
    status: "completed"
  }).populate("selectedFreelancer", "name email avatar");

  res.status(200).json({
    success: true,
    completedProjects
  });
});