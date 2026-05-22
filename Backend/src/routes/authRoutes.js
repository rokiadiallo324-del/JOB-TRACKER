const { Router } = require("express");

function createAuthRouter(controller, requireAuth) {
  const router = Router();

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", requireAuth, controller.me);

  return router;
}

module.exports = { createAuthRouter };
