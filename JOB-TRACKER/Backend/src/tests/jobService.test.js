// tests/jobService.test.js
// ============================================================
// Unit tests for business logic (service + validator).
// Uses an in-memory SQLite database — no file I/O, no HTTP.
// ============================================================

const Database = require("better-sqlite3");
const { createJobService } = require("../services/jobService");
const {
  validateCreateJob,
  validateUpdateJob,
  validateJobQuery,
} = require("../validators/jobValidator");

// ---- Setup in-memory DB ----
let db;
let service;
let rawService;
const USER_ID = 1;
const OTHER_USER_ID = 2;

beforeEach(() => {
  db = new Database(":memory:");
  db.pragma("journal_mode = WAL");

   db.exec(`
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE categories (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      color      TEXT NOT NULL DEFAULT '#6366f1',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name)
    );
    CREATE TABLE jobs (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
      company      TEXT NOT NULL,
      position     TEXT NOT NULL,
      location     TEXT,
      status       TEXT NOT NULL DEFAULT 'applied',
      salary_min   INTEGER,
      salary_max   INTEGER,
      url          TEXT,
      notes        TEXT,
      category_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      applied_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO users (name, email, password_hash)
      VALUES ('User One', 'one@example.com', 'hash'), ('User Two', 'two@example.com', 'hash');
    INSERT INTO categories (user_id, name, color)
      VALUES (1, 'Tech', '#6366f1'), (1, 'Finance', '#10b981'), (2, 'Tech', '#6366f1');
  `);

  rawService = createJobService(db);
  service = {
    ...rawService,
    getAllJobs: (filters) => rawService.getAllJobs(USER_ID, filters),
    getJobById: (id) => rawService.getJobById(USER_ID, id),
    createJob: (data) => rawService.createJob(USER_ID, data),
    updateJob: (id, data) => rawService.updateJob(USER_ID, id, data),
    deleteJob: (id) => rawService.deleteJob(USER_ID, id),
    getStats: () => rawService.getStats(USER_ID),
    getAllCategories: () => rawService.getAllCategories(USER_ID),
    createCategory: (data) => rawService.createCategory(USER_ID, data),
    deleteCategory: (id) => rawService.deleteCategory(USER_ID, id),
  };
});

afterEach(() => {
  db.close();
});

// ============================================================
// VALIDATOR TESTS
// ============================================================

describe("validateCreateJob", () => {
  test("passes with valid minimal input", () => {
    const { valid } = validateCreateJob({ company: "Google", position: "SWE" });
    expect(valid).toBe(true);
  });

  test("fails when company is missing", () => {
    const { valid, errors } = validateCreateJob({ position: "SWE" });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("company"))).toBe(true);
  });


  test("fails when position is missing", () => {
    const { valid, errors } = validateCreateJob({ company: "Google" });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("position"))).toBe(true);
  });

  test("fails with invalid status", () => {
    const { valid, errors } = validateCreateJob({
      company: "A",
      position: "B",
      status: "hired",
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("status"))).toBe(true);
  });



  test("fails when salary_min > salary_max", () => {
    const { valid, errors } = validateCreateJob({
      company: "A",
      position: "B",
      salary_min: 100000,
      salary_max: 50000,
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("salary_min"))).toBe(true);
  });

  test("fails with invalid URL", () => {
    const { valid, errors } = validateCreateJob({
      company: "A",
      position: "B",
      url: "not-a-url",
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes("url"))).toBe(true);
  });


  test("passes with valid URL", () => {
    const { valid } = validateCreateJob({
      company: "A",
      position: "B",
      url: "https://example.com/job/123",
    });
    expect(valid).toBe(true);
  });

  test("fails when company exceeds 100 chars", () => {
    const { valid } = validateCreateJob({
      company: "A".repeat(101),
      position: "B",
    });
    expect(valid).toBe(false);
  });
});

describe("validateUpdateJob", () => {
  test("passes with empty object (no required fields)", () => {
    const { valid } = validateUpdateJob({});
    expect(valid).toBe(true);
  });


  test("fails with invalid status on update", () => {
    const { valid } = validateUpdateJob({ status: "unknown" });
    expect(valid).toBe(false);
  });

  test("passes with valid partial update", () => {
    const { valid } = validateUpdateJob({ status: "offer", salary_min: 60000 });
    expect(valid).toBe(true);
  });
});

describe("validateJobQuery", () => {
  test("passes with valid status filter", () => {
    const { valid } = validateJobQuery({ status: "applied" });
    expect(valid).toBe(true);
  });


  test("fails with invalid status filter", () => {
    const { valid } = validateJobQuery({ status: "pending" });
    expect(valid).toBe(false);
  });

  test("fails with non-numeric category_id", () => {
    const { valid } = validateJobQuery({ category_id: "abc" });
    expect(valid).toBe(false);
  });

  test("passes with numeric category_id as string", () => {
    const { valid } = validateJobQuery({ category_id: "1" });
    expect(valid).toBe(true);
  });
});

// ============================================================
// SERVICE TESTS
// ============================================================

describe("jobService.createJob", () => {
  test("creates a job and returns it with an id", () => {
    const job = service.createJob({ company: "Stripe", position: "Backend Eng" });
    expect(job.id).toBeDefined();
    expect(job.company).toBe("Stripe");
    expect(job.status).toBe("applied");
  });

  test("trims whitespace from company/position", () => {
    const job = service.createJob({ company: "  Meta  ", position: "  PM  " });
    expect(job.company).toBe("Meta");
    expect(job.position).toBe("PM");
  });


  test("stores all optional fields", () => {
    const job = service.createJob({
      company: "X",
      position: "Y",
      location: "Remote",
      status: "interview",
      salary_min: 70000,
      salary_max: 90000,
      url: "https://x.com/jobs/1",
      notes: "Fast reply",
      category_id: 1,
    });
    expect(job.location).toBe("Remote");
    expect(job.status).toBe("interview");
    expect(job.salary_min).toBe(70000);
    expect(job.category_name).toBe("Tech");
  });
});

describe("jobService.getAllJobs", () => {
  beforeEach(() => {
    service.createJob({ company: "A", position: "Dev", status: "applied", category_id: 1 });
    service.createJob({ company: "B", position: "PM", status: "interview", category_id: 2 });
    service.createJob({ company: "C", position: "QA", status: "rejected" });
  });

  test("returns all jobs when no filter", () => {
    expect(service.getAllJobs()).toHaveLength(3);
  });

  test("filters by status", () => {
    const result = service.getAllJobs({ status: "applied" });
    expect(result).toHaveLength(1);
    expect(result[0].company).toBe("A");
  });

  test("filters by category_id", () => {
    const result = service.getAllJobs({ category_id: 2 });
    expect(result).toHaveLength(1);
    expect(result[0].company).toBe("B");
  });

  test("searches by company name", () => {
    const result = service.getAllJobs({ search: "B" });
    expect(result).toHaveLength(1);
    expect(result[0].company).toBe("B");
  });


  test("combines filters", () => {
    const result = service.getAllJobs({ status: "applied", search: "A" });
    expect(result).toHaveLength(1);
  });

  test("returns empty array when nothing matches", () => {
    const result = service.getAllJobs({ search: "zzznomatch" });
    expect(result).toHaveLength(0);
  });

  test("does not return another user's jobs", () => {
    service.createJob({ company: "Mine", position: "Dev" });
    rawService.createJob(OTHER_USER_ID, { company: "Theirs", position: "PM", category_id: 3 });

    const result = service.getAllJobs();
    expect(result.map((job) => job.company)).toContain("Mine");
    expect(result.map((job) => job.company)).not.toContain("Theirs");
  });
});

describe("jobService.getJobById", () => {
  test("returns null for non-existent id", () => {
    expect(service.getJobById(9999)).toBeUndefined();
  });

  test("returns the correct job", () => {
    const created = service.createJob({ company: "Spotify", position: "Data Eng" });
    const found = service.getJobById(created.id);
    expect(found.company).toBe("Spotify");
  });

  test("does not return a job owned by another user", () => {
    const otherJob = rawService.createJob(OTHER_USER_ID, {
      company: "Private Co",
      position: "Designer",
      category_id: 3,
    });

    expect(service.getJobById(otherJob.id)).toBeUndefined();
  });
});

describe("jobService.updateJob", () => {
  test("updates specified fields only", () => {
    const job = service.createJob({ company: "Old Co", position: "Dev" });
    const updated = service.updateJob(job.id, { company: "New Co", status: "offer" });
    expect(updated.company).toBe("New Co");
    expect(updated.position).toBe("Dev"); // unchanged
    expect(updated.status).toBe("offer");
  });

  test("returns null for non-existent id", () => {
    expect(service.updateJob(9999, { company: "X" })).toBeNull();
  });
});

describe("jobService.deleteJob", () => {
  test("deletes an existing job", () => {
    const job = service.createJob({ company: "Del Co", position: "Analyst" });
    expect(service.deleteJob(job.id)).toBe(true);
    expect(service.getJobById(job.id)).toBeUndefined();
  });

  test("returns false for non-existent id", () => {
    expect(service.deleteJob(9999)).toBe(false);
  });

  test("cannot delete another user's job", () => {
    const otherJob = rawService.createJob(OTHER_USER_ID, {
      company: "Other Co",
      position: "Analyst",
      category_id: 3,
    });

    expect(service.deleteJob(otherJob.id)).toBe(false);
    expect(rawService.getJobById(OTHER_USER_ID, otherJob.id)).toBeDefined();
  });
});

describe("jobService.getStats", () => {
  test("returns total count and byStatus breakdown", () => {
    service.createJob({ company: "A", position: "X", status: "applied" });
    service.createJob({ company: "B", position: "Y", status: "interview" });
    service.createJob({ company: "C", position: "Z", status: "applied" });

    const stats = service.getStats();
    expect(stats.total).toBe(3);
    expect(stats.byStatus.find((s) => s.status === "applied").count).toBe(2);
    expect(stats.recentJobs.length).toBeLessThanOrEqual(5);
  });
});

describe("jobService categories", () => {
  test("getAllCategories returns seeded categories", () => {
    const cats = service.getAllCategories();
    expect(cats.length).toBeGreaterThanOrEqual(2);
  });

   test("createCategory adds a new one", () => {
    const cat = service.createCategory({ name: "Legal", color: "#0ea5e9" });
    expect(cat.id).toBeDefined();
    expect(cat.name).toBe("Legal");
  });

  test("deleteCategory removes it", () => {
    const cat = service.createCategory({ name: "Temp" });
    expect(service.deleteCategory(cat.id)).toBe(true);
  });

  test("deleteCategory returns false for non-existent id", () => {
    expect(service.deleteCategory(9999)).toBe(false);
  });
});
