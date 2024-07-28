import registerEnvVars from "./env-vars";
import { envSchema } from "../constants";
import { FastifyInstance } from "fastify";
import registerCors from "./cors";
import { EnvVars } from "../types";

const registerPlugins = async (app: FastifyInstance) => {
  await registerEnvVars(app, { dotenv: true, schema: envSchema });

  const { CORS_ORIGIN } = app.getEnvs<EnvVars>();
  await registerCors(app, { origin: CORS_ORIGIN });
};

export default registerPlugins;
