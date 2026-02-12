// controllers/vehiculos.controller.js

let vehiculos = [
  {
    id: 1,
    placa: "ABC12D",
    marca: "Yamaha",
    modelo: "FZ 2.0",
    anio: 2022,
    cilindraje: 149,
    color: "Negro",
    propietario: "Ronald Ramos",
    kmActual: 24500,
    notas: "Moto principal",
  },
];

// ✅ GET: listar todos
export const getVehiculos = (req, res) => {
  return res.json(vehiculos);
};

// ✅ GET: obtener uno por ID
export const getVehiculoById = (req, res) => {
  const id = Number(req.params.id);
  const vehiculo = vehiculos.find((v) => v.id === id);

  if (!vehiculo) {
    return res.status(404).json({ message: "Vehículo no encontrado" });
  }

  return res.json(vehiculo);
};

// ✅ POST: crear
export const postVehiculo = (req, res) => {
  const nuevo = req.body;

  if (!nuevo?.placa || !nuevo?.marca || !nuevo?.modelo) {
    return res.status(400).json({
      message: "Faltan datos obligatorios (placa, marca, modelo)",
    });
  }

  const existePlaca = vehiculos.some((v) => v.placa === nuevo.placa);
  if (existePlaca) {
    return res.status(409).json({ message: "Ya existe un vehículo con esa placa" });
  }

  const id = vehiculos.length ? Math.max(...vehiculos.map((v) => v.id)) + 1 : 1;

  const vehiculoCreado = {
    id,
    placa: nuevo.placa,
    marca: nuevo.marca,
    modelo: nuevo.modelo,
    anio: nuevo.anio ?? null,
    cilindraje: nuevo.cilindraje ?? null,
    color: nuevo.color ?? "",
    propietario: nuevo.propietario ?? "",
    kmActual: nuevo.kmActual ?? 0,
    notas: nuevo.notas ?? "",
  };

  vehiculos.push(vehiculoCreado);
  return res.status(201).json(vehiculoCreado);
};

// ✅ PUT: actualizar por ID
export const putVehiculo = (req, res) => {
  const id = Number(req.params.id);
  const index = vehiculos.findIndex((v) => v.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Vehículo no encontrado" });
  }

  // No permitimos cambiar el id
  const actualizado = { ...vehiculos[index], ...req.body, id };

  // Validación básica de placa duplicada (si la cambian)
  if (req.body?.placa) {
    const placaDuplicada = vehiculos.some(
      (v) => v.placa === req.body.placa && v.id !== id
    );
    if (placaDuplicada) {
      return res.status(409).json({ message: "Esa placa ya la tiene otro vehículo" });
    }
  }

  vehiculos[index] = actualizado;
  return res.json(actualizado);
};

// ✅ DELETE: eliminar por ID
export const deleteVehiculo = (req, res) => {
  const id = Number(req.params.id);
  const existe = vehiculos.some((v) => v.id === id);

  if (!existe) {
    return res.status(404).json({ message: "Vehículo no encontrado" });
  }

  vehiculos = vehiculos.filter((v) => v.id !== id);
  return res.json({ message: "Vehículo eliminado correctamente" });
};
