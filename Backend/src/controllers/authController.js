function validateAuthBody(body, mode) {
  const errors = [];
  const email = body.email;
  const password = body.password;

  if (mode === "register") {
    if (!body.name || typeof body.name !== "string" || body.name.trim().length < 1) {
      errors.push("name is required.");
    } else if (body.name.trim().length > 80) {
      errors.push("name must be 80 characters or fewer.");
    }
  }

  if (!email || typeof email !== "string") {
    errors.push("email is required.");
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push("email must be valid.");
  }

  if (!password || typeof password !== "string") {
    errors.push("password is required.");
  } else if (password.length < 6) {
    errors.push("password must be at least 6 characters.");
  }

  return { valid: errors.length === 0, errors };
}

function createAuthController(authService) {
  function register(req, res) {
    const { valid, errors } = validateAuthBody(req.body, "register");
    if (!valid) return res.status(422).json({ errors });

    try {
      return res.status(201).json(authService.register(req.body));
    } catch (err) {
      if (err.code === "EMAIL_EXISTS") {
        return res.status(409).json({ errors: ["An account with this email already exists."] });
      }
      throw err;
    }
  }

  function login(req, res) {
    const { valid, errors } = validateAuthBody(req.body, "login");
    if (!valid) return res.status(422).json({ errors });

    try {
      return res.status(200).json(authService.login(req.body));
    } catch (err) {
      if (err.code === "INVALID_CREDENTIALS") {
        return res.status(401).json({ errors: ["Invalid email or password."] });
      }
      throw err;
    }
  }

  function me(req, res) {
    return res.status(200).json({ user: req.user });
  }

  return { register, login, me };
}

module.exports = { createAuthController };
