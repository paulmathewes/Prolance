const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const Project = require("../models/projectModel"); // 👈 ADD THIS
const Contract = require("../models/contractModel");
const createPaymentIntent = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    const contract = await Contract.findOne({ project: project._id });

    if (!contract) {
      return res.status(400).json({
        success: false,
        message: "No contract found for this project",
      });
    }

    const amount = contract.agreedAmount;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100,
      currency: "inr",
    });

    res.status(200).json({
      success: true,
      clientSecret: paymentIntent.client_secret,
    });

  } catch (error) {
    console.error("Stripe Error:", error);

    res.status(500).json({
      success: false,
      message: error.message || "Payment intent failed",
    });
  }
};

module.exports = { createPaymentIntent };