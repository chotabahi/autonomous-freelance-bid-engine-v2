import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bidsRouter from "./bids";
import logsRouter from "./logs";
import profileRouter from "./profile";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bidsRouter);
router.use(logsRouter);
router.use(profileRouter);

export default router;
