import service from '../services/solicitudes.service.js';

const listar = async (req, res) => res.json(await service.listar(req.sesion, req.query));
const contadores = async (req, res) => res.json(await service.contadores());
const unidadesLibres = async (req, res) => res.json(await service.unidadesLibres(req.query));
const obtener = async (req, res) => res.json(await service.obtener(req.params.id, req.sesion));
const porCodigoPrestamo = async (req, res) => res.json(await service.obtenerPorCodigoPrestamo(req.params.codigo));
const crear = async (req, res) => res.status(201).json(await service.crear(req.body, req.sesion));
const aprobar = async (req, res) => res.json(await service.aprobar(req.params.id, req.body));
const rechazar = async (req, res) => res.json(await service.rechazar(req.params.id, req.body));
const cancelar = async (req, res) => res.json(await service.cancelar(req.params.id, req.sesion));
const entregar = async (req, res) => res.json(await service.entregar(req.params.id, req.body));
const devolver = async (req, res) => res.json(await service.devolver(req.params.id, req.body));
const renovar = async (req, res) => res.json(await service.renovar(req.params.id, req.body));

export default { listar, contadores, unidadesLibres, obtener, porCodigoPrestamo, crear, aprobar, rechazar, cancelar, entregar, devolver, renovar };
