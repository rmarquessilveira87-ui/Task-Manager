import { Router, type IRouter } from "express";
import healthRouter from "./health";
import subjectsRouter from "./subjects";
import contactsRouter from "./contacts";
import tasksRouter from "./tasks";
import audioRouter from "./audio";
import messagingRouter from "./messaging";
import overviewRouter from "./overview";

const router: IRouter = Router();

router.use(healthRouter);
router.use(subjectsRouter);
router.use(contactsRouter);
router.use(tasksRouter);
router.use(audioRouter);
router.use(messagingRouter);
router.use(overviewRouter);

export default router;
