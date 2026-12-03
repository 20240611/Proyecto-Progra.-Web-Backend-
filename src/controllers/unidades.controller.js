import service from '../services/equipos.service.js';

const listar = async (req, res) => res.json(await service.listarUnidades(req.query));
const crear = async (req, res) => res.status(201).json(await service.agregarUnidad(req.body));
const cambiarEstado = async (req, res) => {
  const { estado, motivoEstado } = req.body;
  res.json(await service.cambiarEstadoUnidad(req.params.codigo, estado, motivoEstado));
};
const eliminar = async (req, res) => {
  await service.eliminarUnidad(req.params.codigo);
  res.status(204).send();
};

export default { listar, crear, cambiarEstado, eliminar };
