const swaggerJsdoc = require("swagger-jsdoc");
const path = require("path");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Job Tracker API",
      version: "1.0.0",
      description: "RESTful API to manage job applications.",
    },
    servers: [{ url: "http://localhost:3000" }],
    tags: [
      { name: "Jobs" },
      { name: "Categories" },
      { name: "Stats" },
    ],
  },
  apis: [path.join(__dirname, "src/routes/*.js")],
};

let swaggerSpec;
try {
  swaggerSpec = swaggerJsdoc(options);
} catch (err) {
  console.warn("Swagger warning:", err.message);
  swaggerSpec = { openapi: "3.0.0", info: { title: "Job Tracker API", version: "1.0.0" }, paths: {} };
}

module.exports = swaggerSpec;
