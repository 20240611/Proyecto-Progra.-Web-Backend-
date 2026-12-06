import service from '../services/reservas.service.js';

const listar = async (req, res) => res.json(await service.listar(req.sesion, req.query));
const listaEspera = async (req, res) => res.json(await service.listaEspera());
const crear = async (req, res) => res.status(201).json(await service.crear(req.body, req.sesion));
const cancelar = async (req, res) => res.json(await service.cancelar(req.params.id, req.sesion));
const asignar = async (req, res) => res.json(await service.asignar(req.params.id, req.body));
const ocupacion = async (req, res) => res.json(await service.ocupacion(req.query));

export default { ocupacion, listar, listaEspera, crear, cancelar, asignar };
