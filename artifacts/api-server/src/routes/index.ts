import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import accountRouter from "./account";
import portfolioRouter from "./portfolio";
import watchlistRouter from "./watchlist";
import marketRouter from "./market";
import strategiesRouter from "./strategies";
import tradesRouter from "./trades";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(meRouter);
router.use(accountRouter);
router.use(portfolioRouter);
router.use(watchlistRouter);
router.use(marketRouter);
router.use(strategiesRouter);
router.use(tradesRouter);
router.use(insightsRouter);

export default router;
