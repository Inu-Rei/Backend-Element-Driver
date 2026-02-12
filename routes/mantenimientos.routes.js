import { Router } from "express";
import {
  getMantenimientos,
  postMantenimiento,
  putMantenimiento,
  deleteMantenimiento,
} from "../controllers/mantenimientos.controller.js";

const router = Router();

router.get("/", getMantenimientos);
router.post("/", postMantenimiento);
router.put("/:id", putMantenimiento);
router.delete("/:id", deleteMantenimiento);

export default router;
