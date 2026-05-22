// src/services/jobService.js
// ============================================================
// ALL business logic lives here — zero Express dependency.
// Routes only call these functions; this is what we unit-test.
// ============================================================

/**
 * @param {import('better-sqlite3').Database} db
 */
function createJobService(db) {
  // ----------------------------------------------------------
  // JOBS
  // ----------------------------------------------------------

  /**
   * Retrieve all jobs with optional filters and search.
   * @param {number} userId
   * @param {{ status?: string, category_id?: number, search?: string }} filters
   */
  function getAllJobs(userId, filters = {}) {
    let query = `
      SELECT j.*, c.name AS category_name, c.color AS category_color
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
      WHERE j.user_id = ?
    `;
    const params = [userId];

    if (filters.status) {
      query += " AND j.status = ?";
      params.push(filters.status);
    }

    if (filters.category_id) {
      query += " AND j.category_id = ?";
      params.push(Number(filters.category_id));
    }

    if (filters.search) {
      query += " AND (j.company LIKE ? OR j.position LIKE ? OR j.location LIKE ?)";
      const term = `%${filters.search}%`;
      params.push(term, term, term);
    }

    query += " ORDER BY j.updated_at DESC";

    return db.prepare(query).all(...params);
  }

  /**
   * Get a single job by ID.
   * @param {number} id
   */
  function getJobById(userId, id) {
    return db
      .prepare(
        `SELECT j.*, c.name AS category_name, c.color AS category_color
         FROM jobs j
         LEFT JOIN categories c ON j.category_id = c.id
         WHERE j.user_id = ? AND j.id = ?`
      )
      .get(userId, id);
  }

  /**
   * Create a new job.
   * @param {object} data
   */
  function ensureCategoryBelongsToUser(userId, categoryId) {
    if (categoryId == null) return null;
    const category = db
      .prepare("SELECT id FROM categories WHERE user_id = ? AND id = ?")
      .get(userId, categoryId);
    if (!category) {
      const err = new Error("CATEGORY_NOT_FOUND");
      err.code = "CATEGORY_NOT_FOUND";
      throw err;
    }
    return categoryId;
  }

  function createJob(userId, data) {
    const stmt = db.prepare(`
      INSERT INTO jobs (user_id, company, position, location, status, salary_min, salary_max, url, notes, category_id)
      VALUES (@user_id, @company, @position, @location, @status, @salary_min, @salary_max, @url, @notes, @category_id)
    `);

    const result = stmt.run({
      user_id: userId,
      company: data.company.trim(),
      position: data.position.trim(),
      location: data.location?.trim() || null,
      status: data.status || "applied",
      salary_min: data.salary_min ?? null,
      salary_max: data.salary_max ?? null,
      url: data.url?.trim() || null,
      notes: data.notes?.trim() || null,
      category_id: ensureCategoryBelongsToUser(userId, data.category_id),
    });

    return getJobById(userId, result.lastInsertRowid);
  }

  /**
   * Update an existing job.
   * @param {number} id
   * @param {object} data
   */
  function updateJob(userId, id, data) {
    const existing = getJobById(userId, id);
    if (!existing) return null;

    const merged = {
      company: data.company !== undefined ? data.company.trim() : existing.company,
      position: data.position !== undefined ? data.position.trim() : existing.position,
      location: data.location !== undefined ? data.location?.trim() || null : existing.location,
      status: data.status !== undefined ? data.status : existing.status,
      salary_min: data.salary_min !== undefined ? data.salary_min : existing.salary_min,
      salary_max: data.salary_max !== undefined ? data.salary_max : existing.salary_max,
      url: data.url !== undefined ? data.url?.trim() || null : existing.url,
      notes: data.notes !== undefined ? data.notes?.trim() || null : existing.notes,
      category_id:
        data.category_id !== undefined
          ? ensureCategoryBelongsToUser(userId, data.category_id)
          : existing.category_id,
      id,
      user_id: userId,
    };

    db.prepare(`
      UPDATE jobs
      SET company = @company,
          position = @position,
          location = @location,
          status = @status,
          salary_min = @salary_min,
          salary_max = @salary_max,
          url = @url,
          notes = @notes,
          category_id = @category_id,
          updated_at = datetime('now')
      WHERE user_id = @user_id AND id = @id
    `).run(merged);

    return getJobById(userId, id);
  }

  /**
   * Delete a job by ID.
   * @param {number} id
   */
  function deleteJob(userId, id) {
    const result = db.prepare("DELETE FROM jobs WHERE user_id = ? AND id = ?").run(userId, id);
    return result.changes > 0;
  }

    /**
     * Return aggregate statistics for the dashboard.
   */
  function getStats(userId) {
    const byStatus = db
      .prepare(
        `SELECT status, COUNT(*) as count
         FROM jobs
         WHERE user_id = ?
         GROUP BY status
         ORDER BY count DESC`
      )
      .all(userId);

    const total = db.prepare("SELECT COUNT(*) as total FROM jobs WHERE user_id = ?").get(userId);
    const recent = db
      .prepare(
        `SELECT j.*, c.name AS category_name FROM jobs j
         LEFT JOIN categories c ON j.category_id = c.id
         WHERE j.user_id = ?
         ORDER BY j.applied_at DESC LIMIT 5`
      )
      .all(userId);
    return { total: total.total, byStatus, recentJobs: recent };
  }

  // ----------------------------------------------------------
  // CATEGORIES
  // ----------------------------------------------------------

  function getAllCategories(userId) {
    return db.prepare("SELECT * FROM categories WHERE user_id = ? ORDER BY name ASC").all(userId);
  }

  function createCategory(userId, data) {
    const stmt = db.prepare(
      "INSERT INTO categories (user_id, name, color) VALUES (@user_id, @name, @color)"
    );
    const result = stmt.run({
      user_id: userId,
      name: data.name.trim(),
      color: data.color || "#6366f1",
    });
    return db.prepare("SELECT * FROM categories WHERE user_id = ? AND id = ?").get(userId, result.lastInsertRowid);
  }

  function deleteCategory(userId, id) {
    const result = db.prepare("DELETE FROM categories WHERE user_id = ? AND id = ?").run(userId, id);
    return result.changes > 0;
  }

  return {
    getAllJobs,
    getJobById,
    createJob,
    updateJob,
    deleteJob,
    getStats,
    getAllCategories,
    createCategory,
    deleteCategory,
  };
}

module.exports = { createJobService };
