import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bidsRouter from "./bids";
import logsRouter from "./logs";
import profileRouter from "./profile";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.json({
    message: "Freelance Bid Engine API is running.",
    health: "/api/healthz",
    docs: "See repository README.md",
  });
});

router.use(healthRouter);
router.use(bidsRouter);
router.use(logsRouter);
router.use(profileRouter);

export default router;
