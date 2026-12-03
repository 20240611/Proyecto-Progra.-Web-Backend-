import service from '../services/reservas.service.js';

const listar = async (req, res) => res.json(await service.listar(req.sesion, req.query));
const listaEspera = async (req, res) => res.json(await service.listaEspera());
const crear = async (req, res) => res.status(201).json(await service.crear(req.body, req.sesion));
const cancelar = async (req, res) => res.json(await service.cancelar(req.params.id, req.sesion));

export default { listar, listaEspera, crear, cancelar };
