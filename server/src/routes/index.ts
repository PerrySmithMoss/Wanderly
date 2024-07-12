import { FastifyInstance } from "fastify";
import routes from "./route";

const registerRoutes = async (app: FastifyInstance) => {
  await app.register(routes, { prefix: "/route" });
};

export default registerRoutes;
