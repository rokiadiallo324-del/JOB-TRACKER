// src/controllers/jobController.js
// ============================================================
// Thin layer: parses HTTP requests, calls the service,
// formats HTTP responses. No business logic here.
// ============================================================

const {
  validateCreateJob,
  validateUpdateJob,
  validateJobQuery,
} = require("../validators/jobValidator");

function createJobController(jobService) {
  // ---- JOBS ------------------------------------------------

  function listJobs(req, res) {
    const { valid, errors } = validateJobQuery(req.query);
    if (!valid) return res.status(400).json({ errors });

    const jobs = jobService.getAllJobs(req.user.id, req.query);
    return res.status(200).json(jobs);
  }

  function getJob(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1)
      return res.status(400).json({ errors: ["id must be a positive integer."] });

    const job = jobService.getJobById(req.user.id, id);
    if (!job) return res.status(404).json({ errors: ["Job not found."] });

    return res.status(200).json(job);
  }

  function createJob(req, res) {
    const { valid, errors } = validateCreateJob(req.body);
    if (!valid) return res.status(422).json({ errors });

    try {
      const job = jobService.createJob(req.user.id, req.body);
      return res.status(201).json(job);
    } catch (err) {
      if (err.code === "CATEGORY_NOT_FOUND") {
        return res.status(404).json({ errors: ["Category not found."] });
      }
      throw err;
    }
  }

  function updateJob(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1)
      return res.status(400).json({ errors: ["id must be a positive integer."] });

    const { valid, errors } = validateUpdateJob(req.body);
    if (!valid) return res.status(422).json({ errors });

    let job;
    try {
      job = jobService.updateJob(req.user.id, id, req.body);
    } catch (err) {
      if (err.code === "CATEGORY_NOT_FOUND") {
        return res.status(404).json({ errors: ["Category not found."] });
      }
      throw err;
    }
    if (!job) return res.status(404).json({ errors: ["Job not found."] });

    return res.status(200).json(job);
  }

  function deleteJob(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1)
      return res.status(400).json({ errors: ["id must be a positive integer."] });

    const deleted = jobService.deleteJob(req.user.id, id);
    if (!deleted) return res.status(404).json({ errors: ["Job not found."] });

    return res.status(204).send();
  }

  function getStats(req, res) {
    const stats = jobService.getStats(req.user.id);
    return res.status(200).json(stats);
  }

   // ---- CATEGORIES -----------------------------------------

  function listCategories(req, res) {
    const categories = jobService.getAllCategories(req.user.id);
    return res.status(200).json(categories);
  }

  function createCategory(req, res) {
    const { name, color } = req.body;
    if (!name || typeof name !== "string" || name.trim().length < 1) {
      return res.status(422).json({ errors: ["name is required."] });
    }
    if (name.trim().length > 50) {
      return res.status(422).json({ errors: ["name must be 50 characters or fewer."] });
    }
    try {
      const category = jobService.createCategory(req.user.id, { name, color });
      return res.status(201).json(category);
    } catch (err) {
      if (err.message.includes("UNIQUE")) {
        return res.status(409).json({ errors: ["A category with this name already exists."] });
      }
      throw err;
    }
  }

  function deleteCategory(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1)
      return res.status(400).json({ errors: ["id must be a positive integer."] });

    const deleted = jobService.deleteCategory(req.user.id, id);
    if (!deleted) return res.status(404).json({ errors: ["Category not found."] });

    return res.status(204).send();
  }

  return {
    listJobs,
    getJob,
    createJob,
    updateJob,
    deleteJob,
    getStats,
    listCategories,
    createCategory,
    deleteCategory,
  };
}

module.exports = { createJobController };
