import express from "express";
import { auth } from "./src/middleware/auth.js";
// config.js
const swaggerJsDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");


const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "BetterAuth API",
      version: "1.0.0",
      description: "Authentication API with BetterAuth and Swagger",
    },
    servers: [
      {
        url: "http://localhost:3000/api",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: ["./routes/*.js", "./controllers/*.js"], // adjust if paths differ
};

const swaggerSpec = swaggerJsDoc(swaggerOptions);

function setupSwagger(app) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

module.exports = { setupSwagger };
const app = express();

app.use(express.json());

// Register Better Auth routes
app.use("/auth", auth.express());

// Example protected route
app.get("/me", auth.protect(), (req, res) => {
  res.json({ user: req.user });
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running on port 3000");
});

