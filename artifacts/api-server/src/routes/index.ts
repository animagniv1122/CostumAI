import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import themesRouter from "./themes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(themesRouter);

export default router;
