// ✅ server.js (REEMPLAZAR TODO)
import express from "express";
import cors from "cors";
import "dotenv/config";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// ✅ Carpeta y archivos JSON
const dataDir = path.resolve("data");

const fileUsers = path.join(dataDir, "users.json");
const fileVehiculos = path.join(dataDir, "vehiculos.json");
const fileMantenimientos = path.join(dataDir, "mantenimientos.json");
const fileDocumentos = path.join(dataDir, "documentos.json");

function ensureDataFiles() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

  if (!fs.existsSync(fileUsers)) fs.writeFileSync(fileUsers, "[]", "utf-8");
  if (!fs.existsSync(fileVehiculos)) fs.writeFileSync(fileVehiculos, "[]", "utf-8");
  if (!fs.existsSync(fileMantenimientos)) fs.writeFileSync(fileMantenimientos, "[]", "utf-8");
  if (!fs.existsSync(fileDocumentos)) fs.writeFileSync(fileDocumentos, "[]", "utf-8");
}

function readJson(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw || "[]");
  } catch {
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

ensureDataFiles();

// ======================
// ✅ Helpers Auth (hash simple + salt)
// ======================
function makeId() {
  return Date.now().toString(); // suficiente para tu proyecto
}

function hashPassword(password, salt) {
  // PBKDF2 (mejor que sha simple)
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return hash;
}

function normalizeUsername(u) {
  return String(u || "").trim().toLowerCase();
}

function requireUser(req, res, next) {
  const userId = String(req.header("x-user-id") || "").trim();
  if (!userId) return res.status(401).json({ message: "Falta header x-user-id. Inicia sesión." });

  const users = readJson(fileUsers);
  const uArr = Array.isArray(users) ? users : [];
  const exists = uArr.some((u) => String(u.id) === userId);
  if (!exists) return res.status(401).json({ message: "Usuario inválido. Inicia sesión de nuevo." });

  req.userId = userId;
  next();
}

// ✅ Ruta de prueba
app.get("/", (req, res) => {
  res.json({ ok: true, message: "Backend Element Driver funcionando ✅" });
});

// ======================
// ✅ AUTH
// ======================

// Registrar usuario
app.post("/api/auth/register", (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || "");

  if (!username) return res.status(400).json({ message: "username es obligatorio." });
  if (username.length < 3) return res.status(400).json({ message: "El usuario debe tener mínimo 3 caracteres." });

  if (!password) return res.status(400).json({ message: "password es obligatorio." });
  if (password.length < 4) return res.status(400).json({ message: "La contraseña debe tener mínimo 4 caracteres." });

  const users = readJson(fileUsers);
  const arr = Array.isArray(users) ? users : [];

  const yaExiste = arr.some((u) => normalizeUsername(u.username) === username);
  if (yaExiste) return res.status(409).json({ message: "Ese usuario ya existe." });

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);

  const nuevo = {
    id: makeId(),
    username,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  arr.unshift(nuevo);
  writeJson(fileUsers, arr);

  // ✅ devolvemos userId para que puedas loguearlo de una
  return res.status(201).json({ ok: true, userId: nuevo.id, username: nuevo.username });
});

// Login usuario
app.post("/api/auth/login", (req, res) => {
  const username = normalizeUsername(req.body?.username);
  const password = String(req.body?.password || "");

  if (!username || !password) {
    return res.status(400).json({ message: "username y password son obligatorios." });
  }

  const users = readJson(fileUsers);
  const arr = Array.isArray(users) ? users : [];

  const user = arr.find((u) => normalizeUsername(u.username) === username);
  if (!user) return res.status(401).json({ message: "Usuario o contraseña incorrectos." });

  const hash = hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    return res.status(401).json({ message: "Usuario o contraseña incorrectos." });
  }

  return res.json({ ok: true, userId: user.id, username: user.username });
});

// ======================
// ✅ VEHÍCULOS (CRUD) - POR USUARIO
// ======================

app.get("/api/vehiculos", requireUser, (req, res) => {
  const data = readJson(fileVehiculos);
  const arr = Array.isArray(data) ? data : [];
  const mine = arr.filter((v) => String(v.userId) === String(req.userId));
  return res.json(mine);
});

app.get("/api/vehiculos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);
  const data = readJson(fileVehiculos);
  const arr = Array.isArray(data) ? data : [];

  const vehiculo = arr.find((v) => Number(v.id) === id && String(v.userId) === String(req.userId));
  if (!vehiculo) return res.status(404).json({ message: "Vehículo no encontrado" });

  return res.json(vehiculo);
});

app.post("/api/vehiculos", requireUser, (req, res) => {
  const data = readJson(fileVehiculos);
  const arr = Array.isArray(data) ? data : [];

  const { placa, marca, modelo } = req.body;

  if (!placa || !marca || !modelo) {
    return res.status(400).json({ message: "Faltan datos obligatorios (placa, marca, modelo)" });
  }

  const placaNorm = String(placa).trim().toUpperCase();

  // ✅ placa única por usuario (no global)
  const existePlaca = arr.some(
    (v) => String(v.userId) === String(req.userId) && String(v.placa).toUpperCase() === placaNorm
  );
  if (existePlaca) return res.status(409).json({ message: "Ya existe un vehículo con esa placa" });

  const nuevo = {
    id: Date.now(),
    userId: req.userId,
    ...req.body,
    placa: placaNorm,
  };

  arr.unshift(nuevo);
  writeJson(fileVehiculos, arr);

  return res.status(201).json(nuevo);
});

app.put("/api/vehiculos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);
  const data = readJson(fileVehiculos);
  const arr = Array.isArray(data) ? data : [];

  const index = arr.findIndex((v) => Number(v.id) === id && String(v.userId) === String(req.userId));
  if (index === -1) return res.status(404).json({ message: "Vehículo no encontrado" });

  if (req.body?.placa) {
    const nuevaPlaca = String(req.body.placa).trim().toUpperCase();
    const placaDuplicada = arr.some(
      (v) =>
        String(v.userId) === String(req.userId) &&
        String(v.placa).toUpperCase() === nuevaPlaca &&
        Number(v.id) !== id
    );
    if (placaDuplicada) return res.status(409).json({ message: "Esa placa ya la tiene otro vehículo" });
    req.body.placa = nuevaPlaca;
  }

  const actualizado = { ...arr[index], ...req.body, id, userId: req.userId };
  arr[index] = actualizado;

  writeJson(fileVehiculos, arr);
  return res.json(actualizado);
});

app.delete("/api/vehiculos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);

  const vehiculos = readJson(fileVehiculos);
  const vArr = Array.isArray(vehiculos) ? vehiculos : [];

  const existe = vArr.some((v) => Number(v.id) === id && String(v.userId) === String(req.userId));
  if (!existe) return res.status(404).json({ message: "Vehículo no encontrado" });

  // borrar vehículo del usuario
  const filtradoVehiculos = vArr.filter(
    (v) => !(Number(v.id) === id && String(v.userId) === String(req.userId))
  );
  writeJson(fileVehiculos, filtradoVehiculos);

  // limpiar mantenimientos asociados del mismo usuario
  const mantenimientos = readJson(fileMantenimientos);
  const mArr = Array.isArray(mantenimientos) ? mantenimientos : [];
  writeJson(
    fileMantenimientos,
    mArr.filter((m) => !(Number(m.vehiculoId) === id && String(m.userId) === String(req.userId)))
  );

  // limpiar documentos asociados del mismo usuario
  const documentos = readJson(fileDocumentos);
  const dArr = Array.isArray(documentos) ? documentos : [];
  writeJson(
    fileDocumentos,
    dArr.filter((d) => !(Number(d.vehiculoId) === id && String(d.userId) === String(req.userId)))
  );

  return res.json({ message: "Vehículo eliminado correctamente" });
});

// ======================
// ✅ MANTENIMIENTOS (CRUD) - POR USUARIO
// ======================

app.get("/api/mantenimientos", requireUser, (req, res) => {
  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const vehiculoId = req.query.vehiculoId ? Number(req.query.vehiculoId) : null;

  let mine = arr.filter((m) => String(m.userId) === String(req.userId));
  if (vehiculoId) mine = mine.filter((m) => Number(m.vehiculoId) === vehiculoId);

  return res.json(mine);
});

app.post("/api/mantenimientos", requireUser, (req, res) => {
  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const { vehiculoId, tipo, fecha } = req.body;

  if (!vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!tipo?.trim()) return res.status(400).json({ message: "El tipo es obligatorio." });
  if (!fecha?.trim()) return res.status(400).json({ message: "La fecha es obligatoria (YYYY-MM-DD)." });

  // validar que el vehículo exista y sea del usuario
  const vehiculos = readJson(fileVehiculos);
  const vArr = Array.isArray(vehiculos) ? vehiculos : [];
  const existeVehiculo = vArr.some(
    (v) => Number(v.id) === Number(vehiculoId) && String(v.userId) === String(req.userId)
  );
  if (!existeVehiculo) return res.status(404).json({ message: "El vehículo no existe (o no es tuyo)." });

  const nuevo = {
    id: Date.now(),
    userId: req.userId,
    vehiculoId: Number(vehiculoId),
    tipo: tipo.trim(),
    fecha: fecha.trim(),
    km: req.body.km === "" || req.body.km == null ? null : Number(req.body.km),
    costo: req.body.costo === "" || req.body.costo == null ? null : Number(req.body.costo),
    descripcion: (req.body.descripcion ?? "").trim(),
  };

  arr.unshift(nuevo);
  writeJson(fileMantenimientos, arr);

  return res.status(201).json(nuevo);
});

app.put("/api/mantenimientos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const index = arr.findIndex((m) => Number(m.id) === id && String(m.userId) === String(req.userId));
  if (index === -1) return res.status(404).json({ message: "Mantenimiento no encontrado." });

  // si cambian vehiculoId, validar que sea del usuario
  if (req.body?.vehiculoId) {
    const vehiculos = readJson(fileVehiculos);
    const vArr = Array.isArray(vehiculos) ? vehiculos : [];
    const okVehiculo = vArr.some(
      (v) => Number(v.id) === Number(req.body.vehiculoId) && String(v.userId) === String(req.userId)
    );
    if (!okVehiculo) return res.status(404).json({ message: "El vehículo no existe (o no es tuyo)." });
  }

  const actualizado = { ...arr[index], ...req.body, id, userId: req.userId };

  // normalizar
  if ("vehiculoId" in actualizado) actualizado.vehiculoId = Number(actualizado.vehiculoId);
  if ("km" in actualizado) actualizado.km = actualizado.km === "" ? null : Number(actualizado.km);
  if ("costo" in actualizado) actualizado.costo = actualizado.costo === "" ? null : Number(actualizado.costo);
  if ("tipo" in actualizado) actualizado.tipo = (actualizado.tipo ?? "").trim();
  if ("fecha" in actualizado) actualizado.fecha = (actualizado.fecha ?? "").trim();
  if ("descripcion" in actualizado) actualizado.descripcion = (actualizado.descripcion ?? "").trim();

  if (!actualizado.vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!actualizado.tipo) return res.status(400).json({ message: "El tipo es obligatorio." });
  if (!actualizado.fecha) return res.status(400).json({ message: "La fecha es obligatoria." });

  arr[index] = actualizado;
  writeJson(fileMantenimientos, arr);

  return res.json(actualizado);
});

app.delete("/api/mantenimientos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileMantenimientos);
  const arr = Array.isArray(data) ? data : [];

  const existe = arr.some((m) => Number(m.id) === id && String(m.userId) === String(req.userId));
  if (!existe) return res.status(404).json({ message: "Mantenimiento no encontrado." });

  const filtrado = arr.filter((m) => !(Number(m.id) === id && String(m.userId) === String(req.userId)));
  writeJson(fileMantenimientos, filtrado);

  return res.json({ message: "Mantenimiento eliminado ✅" });
});

// ======================
// ✅ DOCUMENTOS (CRUD) - POR USUARIO
// ======================

app.get("/api/documentos", requireUser, (req, res) => {
  const data = readJson(fileDocumentos);
  const arr = Array.isArray(data) ? data : [];

  const vehiculoId = req.query.vehiculoId ? Number(req.query.vehiculoId) : null;

  let mine = arr.filter((d) => String(d.userId) === String(req.userId));
  if (vehiculoId) mine = mine.filter((d) => Number(d.vehiculoId) === vehiculoId);

  return res.json(mine);
});

app.post("/api/documentos", requireUser, (req, res) => {
  const data = readJson(fileDocumentos);
  const arr = Array.isArray(data) ? data : [];

  const { vehiculoId, tipo } = req.body;

  if (!vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!tipo?.trim()) return res.status(400).json({ message: "El tipo es obligatorio." });

  // validar vehículo (del usuario)
  const vehiculos = readJson(fileVehiculos);
  const vArr = Array.isArray(vehiculos) ? vehiculos : [];
  const existeVehiculo = vArr.some(
    (v) => Number(v.id) === Number(vehiculoId) && String(v.userId) === String(req.userId)
  );
  if (!existeVehiculo) return res.status(404).json({ message: "El vehículo no existe (o no es tuyo)." });

  const nuevo = {
    id: Date.now(),
    userId: req.userId,
    vehiculoId: Number(vehiculoId),
    tipo: tipo.trim(),
    numero: (req.body.numero ?? "").trim(),
    fechaVencimiento: (req.body.fechaVencimiento ?? "").trim(),
    notas: (req.body.notas ?? "").trim(),
  };

  arr.unshift(nuevo);
  writeJson(fileDocumentos, arr);

  return res.status(201).json(nuevo);
});

app.put("/api/documentos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileDocumentos);
  const arr = Array.isArray(data) ? data : [];

  const index = arr.findIndex((d) => Number(d.id) === id && String(d.userId) === String(req.userId));
  if (index === -1) return res.status(404).json({ message: "Documento no encontrado." });

  // si cambian vehiculoId, validar que sea del usuario
  if (req.body?.vehiculoId) {
    const vehiculos = readJson(fileVehiculos);
    const vArr = Array.isArray(vehiculos) ? vehiculos : [];
    const okVehiculo = vArr.some(
      (v) => Number(v.id) === Number(req.body.vehiculoId) && String(v.userId) === String(req.userId)
    );
    if (!okVehiculo) return res.status(404).json({ message: "El vehículo no existe (o no es tuyo)." });
  }

  const actualizado = { ...arr[index], ...req.body, id, userId: req.userId };

  if ("vehiculoId" in actualizado) actualizado.vehiculoId = Number(actualizado.vehiculoId);
  if ("tipo" in actualizado) actualizado.tipo = (actualizado.tipo ?? "").trim();
  if ("numero" in actualizado) actualizado.numero = (actualizado.numero ?? "").trim();
  if ("fechaVencimiento" in actualizado)
    actualizado.fechaVencimiento = (actualizado.fechaVencimiento ?? "").trim();
  if ("notas" in actualizado) actualizado.notas = (actualizado.notas ?? "").trim();

  if (!actualizado.vehiculoId) return res.status(400).json({ message: "vehiculoId es obligatorio." });
  if (!actualizado.tipo) return res.status(400).json({ message: "El tipo es obligatorio." });

  arr[index] = actualizado;
  writeJson(fileDocumentos, arr);

  return res.json(actualizado);
});

app.delete("/api/documentos/:id", requireUser, (req, res) => {
  const id = Number(req.params.id);

  const data = readJson(fileDocumentos);
  const arr = Array.isArray(data) ? data : [];

  const existe = arr.some((d) => Number(d.id) === id && String(d.userId) === String(req.userId));
  if (!existe) return res.status(404).json({ message: "Documento no encontrado." });

  const filtrado = arr.filter((d) => !(Number(d.id) === id && String(d.userId) === String(req.userId)));
  writeJson(fileDocumentos, filtrado);

  return res.json({ message: "Documento eliminado ✅" });
});

app.listen(PORT, () => console.log(`✅ API corriendo en http://localhost:${PORT}`));
