import type { EnvVars } from "./types";
import { app } from "./lib/server";
import registerPlugins from "./plugins";
import registerRoutes from "./routes";

const start = async () => {
  try {
    await registerPlugins(app);
    await registerRoutes(app);

    const { PORT } = app.getEnvs<EnvVars>();
    await app.listen({ port: PORT });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};
start();
