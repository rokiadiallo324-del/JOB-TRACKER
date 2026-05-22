const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const DEFAULT_CATEGORIES = [
  ["Tech", "#6366f1"],
  ["Finance", "#10b981"],
  ["Healthcare", "#f59e0b"],
  ["Marketing", "#ec4899"],
  ["Other", "#64748b"],
];

const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-this-secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function createAuthService(db) {
  function seedDefaultCategories(userId) {
    const insert = db.prepare(
      "INSERT OR IGNORE INTO categories (user_id, name, color) VALUES (?, ?, ?)"
    );
    DEFAULT_CATEGORIES.forEach(([name, color]) => insert.run(userId, name, color));
  }

  function register({ name, email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
    if (existing) {
      const err = new Error("EMAIL_EXISTS");
      err.code = "EMAIL_EXISTS";
      throw err;
    }

    const passwordHash = bcrypt.hashSync(password, 12);
    const createUser = db.transaction(() => {
      const result = db
        .prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)")
        .run(name.trim(), normalizedEmail, passwordHash);
      seedDefaultCategories(result.lastInsertRowid);
      return db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid);
    });

    const user = createUser();
    return { user: publicUser(user), token: signToken(user) };
  }

  function login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(normalizedEmail);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      const err = new Error("INVALID_CREDENTIALS");
      err.code = "INVALID_CREDENTIALS";
      throw err;
    }

    return { user: publicUser(user), token: signToken(user) };
  }

  function getUserById(id) {
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    return user ? publicUser(user) : null;
  }

  function verifyToken(token) {
    return jwt.verify(token, JWT_SECRET);
  }

  return { register, login, getUserById, verifyToken };
}

module.exports = { createAuthService };
