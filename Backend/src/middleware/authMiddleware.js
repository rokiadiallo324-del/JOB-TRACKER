function createAuthMiddleware(authService) {
  return function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ errors: ["Authentication token required."] });
    }

    try {
      const payload = authService.verifyToken(token);
      const user = authService.getUserById(Number(payload.sub));
      if (!user) return res.status(401).json({ errors: ["Invalid authentication token."] });
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ errors: ["Invalid or expired authentication token."] });
    }
  };
}

module.exports = { createAuthMiddleware };
