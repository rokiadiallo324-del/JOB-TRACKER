// src/routes/jobRoutes.js
const { Router } = require("express");

function createJobRouter(controller) {
  const router = Router();

  // ---- STATISTICS ----------------------------------------

  /**
   * @openapi
   * /api/stats:
   *   get:
   *     summary: Get dashboard statistics
   *     tags: [Stats]
   *     responses:
   *       200:
   *         description: Aggregated stats
   */
  router.get("/stats", controller.getStats);

  // ---- JOBS ----------------------------------------------

  /**
   * @openapi
   * /api/jobs:
   *   get:
   *     summary: List all jobs (with optional filters)
   *     tags: [Jobs]
   *     parameters:
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [applied, interview, offer, rejected, withdrawn]
   *         description: Filter by status
   *       - in: query
   *         name: category_id
   * *         schema:
   *           type: integer
   *         description: Filter by category ID
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *         description: Search in company, position, location
   *     responses:
   *       200:
   *         description: Array of jobs
   *       400:
   *         description: Invalid query parameters
   */
  router.get("/jobs", controller.listJobs);

  /**
   * @openapi
   * /api/jobs/{id}:
   *   get:
   *     summary: Get a job by ID
   *     tags: [Jobs]
   * 
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       200:
   * *         description: The job object
   *       404:
   *         description: Job not found
   */
  router.get("/jobs/:id", controller.getJob);

  /**
   * @openapi
   * /api/jobs:
   *   post:
   *     summary: Create a new job application
   *     tags: [Jobs]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [company, position]
   *             properties:
   *               company:
   *                 type: string
   *                 example: Google
   *               position:
   *                 type: string
   *                 example: Software Engineer
   *               location:
   *                 type: string
   *                 example: Paris, France
   *               status:
   *                 type: string
   *                 enum: [applied, interview, offer, rejected, withdrawn]
   *               salary_min:
   *                 type: integer
   *               salary_max:
   *                 type: integer
   *                 example: 80000
   *               url:
   *                 type: string
   *                 example: https://careers.google.com/jobs/1
   *               notes:
   *                 type: string
   *               category_id:
   *                 type: integer
   *     responses:
   *       201:
   *         description: Job created
   *       422:
   *         description: Validation errors
   */
  router.post("/jobs", controller.createJob);

   /**
   * @openapi
   * /api/jobs/{id}:
   *   patch:
   *     summary: Update a job application
   *     tags: [Jobs]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               company:
   *                 type: string
   *               position:
   *                 type: string
   *               location:
   *                 type: string
   *               status:
   *                 type: string
   *                 enum: [applied, interview, offer, rejected, withdrawn]
   *               salary_min:
   *                 type: integer
   *               salary_max:
   *                 type: integer
   *               url:
   *                 type: string
   *               notes:
   *                 type: string
   *               category_id:
   *                 type: integer
   *     responses:
   *       200:
   *         description: Updated job
   *       404:
   *         description: Job not found
   *       422:
   *          description: Validation errors
   */
  router.patch("/jobs/:id", controller.updateJob);

  /**
   * @openapi
   * /api/jobs/{id}:
   *   delete:
   *     summary: Delete a job application
   *     tags: [Jobs]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       204:
   *         description: Deleted successfully
   *       404:
   *         description: Job not found
   */
  router.delete("/jobs/:id", controller.deleteJob);

  // ---- CATEGORIES ----------------------------------------

  /**
   * @openapi
   * /api/categories:
   *   get:
   *     summary: List all categories
   *     tags: [Categories]
   *     responses:
   *       200:
   *         description: Array of categories
   */
  router.get("/categories", controller.listCategories);

  /**
   * @openapi
   * /api/categories:
   *   post:
   *     summary: Create a new category
   *     tags: [Categories]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [name]
   *             properties:
   *               name:
   *                 type: string
   *                 example: Startups
   *               color:
   *                 type: string
   *                 example: "#f43f5e"
   *     responses:
   *       201:
   *         description: Category created
   *       409:
   *         description: Name already exists
   */
  router.post("/categories", controller.createCategory);

  /**
   * @openapi
   * /api/categories/{id}:
   *   delete:
   *     summary: Delete a category
   *     tags: [Categories]
   *     parameters:
   *        - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       204:
   *         description: Deleted successfully
   *       404:
   *         description: Category not found
   */
  router.delete("/categories/:id", controller.deleteCategory);

  return router;
}

module.exports = { createJobRouter };