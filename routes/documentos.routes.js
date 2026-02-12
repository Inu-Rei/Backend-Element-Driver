import { Router } from "express";
import { getDocumentos } from "../controllers/documentos.controller.js";

const router = Router();

router.get("/", getDocumentos);

export default router;

