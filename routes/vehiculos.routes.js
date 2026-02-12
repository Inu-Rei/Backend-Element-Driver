import { Router } from "express";
import {
  getVehiculos,
  postVehiculo,
  getVehiculoById,
  putVehiculo,
  deleteVehiculo,
} from "../controllers/vehiculos.controller.js";

const router = Router();

// ✅ Listar todos los vehículos
router.get("/", getVehiculos);

// ✅ Obtener un vehículo por ID
router.get("/:id", getVehiculoById);

// ✅ Crear un vehículo
router.post("/", postVehiculo);

// ✅ Actualizar un vehículo por ID
router.put("/:id", putVehiculo);

// ✅ Eliminar un vehículo por ID
router.delete("/:id", deleteVehiculo);

export default router;
