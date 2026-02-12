import { readJson, writeJson, fileMantenimientos, fileVehiculos } from "../data/db.js";

// ✅ GET /api/mantenimientos?vehiculoId=123
export const getMantenimientos = (req, res) => {
  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const vehiculoId = req.query.vehiculoId ? Number(req.query.vehiculoId) : null;

  if (vehiculoId) {
    return res.json(arr.filter((m) => Number(m.vehiculoId) === vehiculoId));
  }

  return res.json(arr);
};

// ✅ POST /api/mantenimientos
export const postMantenimiento = (req, res) => {
  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const { vehiculoId, tipo, fecha, km, costo, descripcion } = req.body;

  if (!vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!tipo?.trim()) return res.status(400).json({ message: "El tipo es obligatorio." });
  if (!fecha?.trim()) return res.status(400).json({ message: "La fecha es obligatoria (YYYY-MM-DD)." });

  // validar que el vehículo exista
  const vehiculos = readJson(fileVehiculos);
  const existeVehiculo =
    Array.isArray(vehiculos) && vehiculos.some((v) => Number(v.id) === Number(vehiculoId));

  if (!existeVehiculo) return res.status(404).json({ message: "El vehículo no existe." });

  const nuevo = {
    id: Date.now(),
    vehiculoId: Number(vehiculoId),
    tipo: tipo.trim(),
    fecha: fecha.trim(),
    km: km === "" || km === null || km === undefined ? null : Number(km),
    costo: costo === "" || costo === null || costo === undefined ? null : Number(costo),
    descripcion: (descripcion ?? "").trim(),
  };

  arr.unshift(nuevo);
  writeJson(fileMantenimientos, arr);

  return res.status(201).json(nuevo);
};

// ✅ PUT /api/mantenimientos/:id
export const putMantenimiento = (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const index = arr.findIndex((m) => Number(m.id) === id);
  if (index === -1) return res.status(404).json({ message: "Mantenimiento no encontrado." });

  // si mandan vehiculoId, validar que exista
  if (req.body?.vehiculoId) {
    const vehiculos = readJson(fileVehiculos);
    const existeVehiculo =
      Array.isArray(vehiculos) && vehiculos.some((v) => Number(v.id) === Number(req.body.vehiculoId));
    if (!existeVehiculo) return res.status(404).json({ message: "El vehículo no existe." });
  }

  const actualizado = { ...arr[index], ...req.body, id };

  // normalizar
  if ("vehiculoId" in actualizado) actualizado.vehiculoId = Number(actualizado.vehiculoId);
  if ("km" in actualizado) actualizado.km = actualizado.km === "" ? null : Number(actualizado.km);
  if ("costo" in actualizado) actualizado.costo = actualizado.costo === "" ? null : Number(actualizado.costo);
  if ("tipo" in actualizado) actualizado.tipo = (actualizado.tipo ?? "").trim();
  if ("fecha" in actualizado) actualizado.fecha = (actualizado.fecha ?? "").trim();
  if ("descripcion" in actualizado) actualizado.descripcion = (actualizado.descripcion ?? "").trim();

  // validaciones mínimas
  if (!actualizado.vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!actualizado.tipo) return res.status(400).json({ message: "El tipo es obligatorio." });
  if (!actualizado.fecha) return res.status(400).json({ message: "La fecha es obligatoria." });

  arr[index] = actualizado;
  writeJson(fileMantenimientos, arr);

  return res.json(actualizado);
};

// ✅ DELETE /api/mantenimientos/:id
export const deleteMantenimiento = (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const existe = arr.some((m) => Number(m.id) === id);
  if (!existe) return res.status(404).json({ message: "Mantenimiento no encontrado." });

  const filtrado = arr.filter((m) => Number(m.id) !== id);
  writeJson(fileMantenimientos, filtrado);

  return res.json({ message: "Mantenimiento eliminado ✅" });
};
