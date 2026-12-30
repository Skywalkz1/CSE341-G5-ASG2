import { disconnectDatabase, isDatabaseReachable } from "@bijak-ppdk/database";
import { createApp } from "./app.js";
import { config } from "./config.js";

const server = createApp().listen(config.port, () => {
  console.log(`Bijak PPDK API running at http://localhost:${config.port}/api/v1`);
});

if (!(await isDatabaseReachable())) {
  console.error("Cannot reach PostgreSQL. Open Docker Desktop, then run: docker compose up -d");
}

function shutDown(): void {
  server.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
