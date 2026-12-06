import { Usuario } from '../models/relaciones.js';
import { hashClave, verificarClave, crearToken } from '../utils/seguridad.js';
import { HttpError } from '../utils/httpError.js';
import RepositoryBase from '../repositories/RepositoryBase.js';

const usuarioRepository = new RepositoryBase(Usuario);

const texto = (v) => String(v ?? '').trim();

async function crearUsuario(datos, rol) {
  const errores = {};
  const correo = texto(datos.correo).toLowerCase();
  const dominioOk = rol === 'encargado'
    ? correo.endsWith('@ulima.edu.pe')
    : correo.endsWith('@aloe.ulima.edu.pe') || correo.endsWith('@ulima.edu.pe');

  if (!texto(datos.nombre)) errores.nombre = 'El nombre es obligatorio.';
  if (!dominioOk) {
    errores.correo = rol === 'encargado'
      ? 'El encargado debe usar correo @ulima.edu.pe.'
      : 'Debe usar un correo institucional (@aloe.ulima.edu.pe o @ulima.edu.pe).';
  }
  if (texto(datos.clave).length < 6) errores.clave = 'La contraseña debe tener al menos 6 caracteres.';
  if (rol === 'estudiante' && !texto(datos.codigo)) errores.codigo = 'El código de estudiante es obligatorio.';
  if (Object.keys(errores).length) throw new HttpError(400, 'Datos inválidos.', errores);

  if (await usuarioRepository.findOneBy({ where: { correo } })) throw new HttpError(409, 'El correo ya se encuentra registrado.');
  const codigo = texto(datos.codigo) || `ENC-${Math.floor(1000 + Math.random() * 9000)}`;
  if (await usuarioRepository.findOneBy({ where: { codigo } })) throw new HttpError(409, 'El código ya se encuentra registrado.');

  return usuarioRepository.create({
    id: `USR-${Date.now()}`,
    codigo,
    nombre: texto(datos.nombre),
    correo,
    clave: hashClave(datos.clave),
    rol,
    carrera: rol === 'estudiante' ? texto(datos.carrera) : null,
    ciclo: rol === 'estudiante' ? texto(datos.ciclo) : null,
    almacenAsignado: rol === 'encargado' ? texto(datos.almacenAsignado) || 'Almacén Central' : null,
    estado: 'activo',
    deuda: 0
  });
}

const registrarEstudiante = (datos) => crearUsuario(datos, 'estudiante');
const registrarEncargado = (datos) => crearUsuario(datos, 'encargado');

const login = async ({ correo, clave }) => {
  const usuario = await usuarioRepository.findOneBy({ where: { correo: texto(correo).toLowerCase() } });
  if (!usuario || !verificarClave(clave, usuario.clave)) throw new HttpError(401, 'Credenciales incorrectas.');
  if (usuario.estado === 'bloqueado') {
    throw new HttpError(403, `Cuenta bloqueada: ${usuario.motivoBloqueo || 'Incumplimiento registrado.'}`);
  }
  return { usuario, token: crearToken({ id: usuario.id, rol: usuario.rol }) };
};

const listar = async ({ rol, estado } = {}) => {
  const where = {};
  if (rol) where.rol = rol;
  if (estado) where.estado = estado;
  return usuarioRepository.findAll({ where, order: [['nombre', 'ASC']] });
};

const obtener = async (id, sesion) => {
  if (sesion.rol !== 'encargado' && sesion.id !== id) throw new HttpError(403, 'No tienes permisos para esta operación.');
  const usuario = await usuarioRepository.findByPk(id);
  if (!usuario) throw new HttpError(404, 'Usuario no encontrado.');
  return usuario;
};

const actualizar = async (id, cambios, sesion) => {
  const esEncargado = sesion.rol === 'encargado';
  if (!esEncargado && sesion.id !== id) throw new HttpError(403, 'No tienes permisos para esta operación.');
  const usuario = await usuarioRepository.findByPk(id);
  if (!usuario) throw new HttpError(404, 'Usuario no encontrado.');

  const permitidos = esEncargado
    ? ['nombre', 'carrera', 'ciclo', 'almacenAsignado', 'estado', 'motivoBloqueo', 'deuda']
    : ['nombre', 'carrera', 'ciclo'];
  const datos = Object.fromEntries(Object.entries(cambios).filter(([k]) => permitidos.includes(k)));

  if (datos.estado !== undefined) {
    if (!['activo', 'bloqueado'].includes(datos.estado)) throw new HttpError(400, 'Estado inválido.');
    if (datos.estado === 'activo') datos.motivoBloqueo = null;
  }
  if (datos.deuda !== undefined) {
    datos.deuda = Number(datos.deuda);
    if (Number.isNaN(datos.deuda) || datos.deuda < 0) throw new HttpError(400, 'La deuda debe ser un monto válido (0 o más).');
  }
  if (datos.nombre !== undefined && !texto(datos.nombre)) throw new HttpError(400, 'El nombre es obligatorio.');

  return usuarioRepository.updateInstance(usuario,datos);
};

export default { registrarEstudiante, registrarEncargado, login, listar, obtener, actualizar };
