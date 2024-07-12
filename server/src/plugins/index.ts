import registerEnvVars from "./env-vars";
import { envSchema } from "../constants";
import { FastifyInstance } from "fastify";

const registerPlugins = async (app: FastifyInstance) => {
  await registerEnvVars(app, { dotenv: true, schema: envSchema });
};

export default registerPlugins;
