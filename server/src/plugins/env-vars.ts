import fastifyEnv from "@fastify/env";
import type { FastifyEnvOptions } from "@fastify/env";
import { FastifyInstance } from "fastify/types/instance";

const registerEnvVars = (app: FastifyInstance, options: FastifyEnvOptions) =>
  app.register(fastifyEnv, options);

export default registerEnvVars;
