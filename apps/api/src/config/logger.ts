import pino from "pino";

const isTest = process.env.NODE_ENV === "test";

const logger = pino({
  level: isTest ? "silent" : process.env.LOG_LEVEL || "info",
});

export default logger;
