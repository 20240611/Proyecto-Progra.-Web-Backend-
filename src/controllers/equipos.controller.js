import service from '../services/equipos.service.js';

// Express 5 reenvía automáticamente los errores de funciones async al middleware de errores.
const listar = async (req, res) => res.json(await service.listarEquipos(req.query));
const resumen = async (req, res) => res.json(await service.resumenInventario());
const obtener = async (req, res) => res.json(await service.obtenerEquipo(req.params.id));
const crear = async (req, res) => res.status(201).json(await service.crearEquipo(req.body));
const actualizar = async (req, res) => res.json(await service.actualizarEquipo(req.params.id, req.body));
const eliminar = async (req, res) => {
  await service.eliminarEquipo(req.params.id);
  res.status(204).send();
};

export default { listar, resumen, obtener, crear, actualizar, eliminar };
