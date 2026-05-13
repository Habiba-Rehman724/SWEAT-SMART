import { Router, type IRouter } from "express";
import healthRouter from "./health";
import fitnessAiRouter from "./fitness-ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/fitness-ai", fitnessAiRouter);

export default router;
