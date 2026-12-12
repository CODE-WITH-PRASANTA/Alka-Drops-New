const SubscriptionPlan = require("../models/SubscriptionPlan");

// @desc    Get all subscription plans
// @route   GET /api/subscription-plans
// @access  Public
const getPlans = async (req, res, next) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ order: 1, createdAt: 1 });

    res.json({
      success: true,
      count: plans.length,
      plans,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new subscription plan
// @route   POST /api/subscription-plans
// @access  Admin
const createPlan = async (req, res, next) => {
  try {
    const { title, subtitle, price, period, description, features, featured, status, order } = req.body;

    if (!title || !price) {
      return res.status(400).json({
        success: false,
        message: "Title and price are required.",
      });
    }

    // Process features array if passed as string or array
    let processedFeatures = [];
    if (Array.isArray(features)) {
      processedFeatures = features.filter((f) => f && f.trim());
    } else if (typeof features === "string") {
      processedFeatures = features
        .split("\n")
        .map((f) => f.trim())
        .filter(Boolean);
    }

    const plan = await SubscriptionPlan.create({
      title: title.trim(),
      subtitle: subtitle ? subtitle.trim() : "",
      price: price.toString().trim(),
      period: period || "MO",
      description: description ? description.trim() : "",
      features: processedFeatures,
      featured: Boolean(featured),
      status: status || "Active",
      order: order ? parseInt(order, 10) : 0,
    });

    res.status(201).json({
      success: true,
      message: "Subscription plan created successfully.",
      plan,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a subscription plan
// @route   PUT /api/subscription-plans/:id
// @access  Admin
const updatePlan = async (req, res, next) => {
  try {
    const { title, subtitle, price, period, description, features, featured, status, order } = req.body;

    let processedFeatures = undefined;
    if (features !== undefined) {
      if (Array.isArray(features)) {
        processedFeatures = features.filter((f) => f && f.trim());
      } else if (typeof features === "string") {
        processedFeatures = features
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean);
      }
    }

    const updateData = {
      ...(title && { title: title.trim() }),
      ...(subtitle !== undefined && { subtitle: subtitle.trim() }),
      ...(price && { price: price.toString().trim() }),
      ...(period && { period }),
      ...(description !== undefined && { description: description.trim() }),
      ...(processedFeatures !== undefined && { features: processedFeatures }),
      ...(featured !== undefined && { featured: Boolean(featured) }),
      ...(status && { status }),
      ...(order !== undefined && { order: parseInt(order, 10) }),
    };

    const plan = await SubscriptionPlan.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!plan) {
      return res.status(404).json({ success: false, message: "Subscription plan not found." });
    }

    res.json({
      success: true,
      message: "Subscription plan updated successfully.",
      plan,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a subscription plan
// @route   DELETE /api/subscription-plans/:id
// @access  Admin
const deletePlan = async (req, res, next) => {
  try {
    const plan = await SubscriptionPlan.findByIdAndDelete(req.params.id);

    if (!plan) {
      return res.status(404).json({ success: false, message: "Subscription plan not found." });
    }

    res.json({
      success: true,
      message: "Subscription plan deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
};

