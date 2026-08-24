import "./env";
import { app } from "./app";
import { config } from "./config";
import logger from "./config/logger";

const start = async () => {
  try {
    if (process.env.NODE_ENV === "development") {
      const fs = require("fs");
      const path = require("path");
      const { pgliteInstance } = require("@repo/database");
      const schemaPath = path.join(__dirname, "../../../packages/database/schema.sql");
      const schemaSql = fs.readFileSync(schemaPath, "utf-8");
      try {
        await pgliteInstance.exec(schemaSql);
        logger.info("Initialized local PGLite dev database");
      } catch (e) {
        logger.info("PGLite database already initialized");
      }
    }

    const port = config.port;
    app.listen(port, () => {
      logger.info(`Server running at http://localhost:${port}`);
    });
  } catch (error) {
    logger.error({ error }, 'Error starting server');
    process.exit(1);
  }
};

process.on('SIGINT', () => {
  logger.info('Stopping server (SIGINT)...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Stopping server (SIGTERM)...');
  process.exit(0);
});

start();
