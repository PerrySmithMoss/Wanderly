import { FastifyInstance } from "fastify/types/instance";
import fastifyCors, { FastifyCorsOptions } from "@fastify/cors";

const registerCors = (app: FastifyInstance, options: FastifyCorsOptions) =>
  app.register(fastifyCors, options);

export default registerCors;
