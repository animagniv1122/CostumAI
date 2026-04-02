import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import themesRouter from "./themes";
import imagesRouter from "./images";

const router: IRouter = Router();

router.use(healthRouter);
router.use(chatRouter);
router.use(themesRouter);
router.use(imagesRouter);

export default router;
