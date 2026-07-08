import { Router, type IRouter } from "express";
import healthRouter from "./health";
import membersRouter from "./members";
import sessionsRouter from "./sessions";
import sequencesRouter from "./sequences";
import soapNotesRouter from "./soap-notes";
import bodyAssessmentsRouter from "./body-assessments";
import paySettingsRouter from "./pay-settings";
import dashboardRouter from "./dashboard";
import portfolioRouter from "./portfolio";

const router: IRouter = Router();

router.use(healthRouter);
router.use(membersRouter);
router.use(sessionsRouter);
router.use(sequencesRouter);
router.use(soapNotesRouter);
router.use(bodyAssessmentsRouter);
router.use(paySettingsRouter);
router.use(dashboardRouter);
router.use(portfolioRouter);

export default router;
