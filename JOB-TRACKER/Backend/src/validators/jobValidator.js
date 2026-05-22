// src/validators/jobValidator.js
// Pure validation functions — no Express dependency.
// Business rules are here so they can be unit-tested independently of routes.

const VALID_STATUSES = ["applied", "interview", "offer", "rejected", "withdrawn"];

/**
 * Validates the payload for creating a job.
 * @param {object} data - Request body fields.
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateCreateJob(data) {
  const errors = [];

  if (!data.company || typeof data.company !== "string" || data.company.trim().length < 1) {
    errors.push("company is required and must be a non-empty string.");
  }
  if (data.company && data.company.trim().length > 100) {
    errors.push("company must be 100 characters or fewer.");
  }

  if (!data.position || typeof data.position !== "string" || data.position.trim().length < 1) {
    errors.push("position is required and must be a non-empty string.");
  }
  if (data.position && data.position.trim().length > 150) {
    errors.push("position must be 150 characters or fewer.");
  }

  if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}.`);
  }

  if (data.salary_min !== undefined && data.salary_min !== null) {
    if (!Number.isInteger(Number(data.salary_min)) || Number(data.salary_min) < 0) {
      errors.push("salary_min must be a non-negative integer.");
    }
  }

  if (data.salary_max !== undefined && data.salary_max !== null) {
    if (!Number.isInteger(Number(data.salary_max)) || Number(data.salary_max) < 0) {
      errors.push("salary_max must be a non-negative integer.");
    }
  }

   if (
    data.salary_min !== undefined &&
    data.salary_max !== undefined &&
    data.salary_min !== null &&
    data.salary_max !== null &&
    Number(data.salary_min) > Number(data.salary_max)
  ) {
    errors.push("salary_min cannot be greater than salary_max.");
  }

  if (data.url && typeof data.url === "string") {
    try {
      new URL(data.url);
    } catch {
      errors.push("url must be a valid URL (e.g. https://example.com).");
    }
  }

  if (data.notes && typeof data.notes === "string" && data.notes.length > 2000) {
    errors.push("notes must be 2000 characters or fewer.");
  }

  return { valid: errors.length === 0, errors };
}
/**
 * Validates the payload for updating a job.
 * Identical rules but all fields are optional.
 * @param {object} data - Partial request body.
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateUpdateJob(data) {
  const errors = [];

  if (data.company !== undefined) {
    if (typeof data.company !== "string" || data.company.trim().length < 1) {
      errors.push("company must be a non-empty string.");
    }
    if (data.company.trim().length > 100) {
      errors.push("company must be 100 characters or fewer.");
    }
  }

  if (data.position !== undefined) {
    if (typeof data.position !== "string" || data.position.trim().length < 1) {
      errors.push("position must be a non-empty string.");
    }
    if (data.position.trim().length > 150) {
      errors.push("position must be 150 characters or fewer.");
    }
  }

  if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}.`);
  }

  if (data.salary_min !== undefined && data.salary_min !== null) {
    if (!Number.isInteger(Number(data.salary_min)) || Number(data.salary_min) < 0) {
      errors.push("salary_min must be a non-negative integer.");
    }
  }

  if (data.salary_max !== undefined && data.salary_max !== null) {
    if (!Number.isInteger(Number(data.salary_max)) || Number(data.salary_max) < 0) {
      errors.push("salary_max must be a non-negative integer.");
    }
  }

  if (
    data.salary_min !== undefined &&
    data.salary_max !== undefined &&
    data.salary_min !== null &&
    data.salary_max !== null &&
    Number(data.salary_min) > Number(data.salary_max)
  ) {
    errors.push("salary_min cannot be greater than salary_max.");
  }

  if (data.url && typeof data.url === "string") {
    try {
      new URL(data.url);
    } catch {
      errors.push("url must be a valid URL (e.g. https://example.com).");
    }
  }
  if (data.notes && typeof data.notes === "string" && data.notes.length > 2000) {
    errors.push("notes must be 2000 characters or fewer.");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates query parameters for the search/filter endpoint.
 * @param {object} query - req.query fields.
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateJobQuery(query) {
  const errors = [];

  if (query.status && !VALID_STATUSES.includes(query.status)) {
    errors.push(`status filter must be one of: ${VALID_STATUSES.join(", ")}.`);
  }

  if (query.category_id && isNaN(Number(query.category_id))) {
    errors.push("category_id filter must be a number.");
  }

  return { valid: errors.length === 0, errors };
}


module.exports = { validateCreateJob, validateUpdateJob, validateJobQuery, VALID_STATUSES };