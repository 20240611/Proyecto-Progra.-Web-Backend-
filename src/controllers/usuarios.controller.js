import service from '../services/usuarios.service.js';

const registrarEstudiante = async (req, res) => res.status(201).json(await service.registrarEstudiante(req.body));
const registrarEncargado = async (req, res) => {
  const codigoAlta = process.env.CODIGO_ALTA_ENCARGADO;
  if (codigoAlta && req.body.invitacion !== codigoAlta) {
    return res.status(403).json({ message: 'Código de alta de encargado incorrecto.' });
  }
  return res.status(201).json(await service.registrarEncargado(req.body));
};
const login = async (req, res) => res.json(await service.login(req.body));        // { usuario, token }
const yo = async (req, res) => res.json(await service.obtener(req.sesion.id, req.sesion));
const listar = async (req, res) => res.json(await service.listar(req.query));
const obtener = async (req, res) => res.json(await service.obtener(req.params.id, req.sesion));
const actualizar = async (req, res) => res.json(await service.actualizar(req.params.id, req.body, req.sesion));

export default { registrarEstudiante, registrarEncargado, login, yo, listar, obtener, actualizar };
