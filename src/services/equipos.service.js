import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Equipo, Unidad, Solicitud, Reserva } from '../models/relaciones.js';
import { ESTADOS } from '../models/unidad.js';
import { HttpError } from '../utils/httpError.js';
import RepositoryBase from '../repositories/RepositoryBase.js';

const equipoRepository = new RepositoryBase(Equipo);
const unidadRepository = new RepositoryBase(Unidad);
const solicitudRepository = new RepositoryBase(Solicitud);
const reservaRepository = new RepositoryBase(Reserva);

export const CATEGORIAS = ['Medición', 'Audiovisual', 'Robótica', 'Cómputo', 'Redes', 'Lab. de física'];

// Transiciones permitidas. 'baja' es terminal.
// 'prestada' la usan los módulos de entrega/devolución (cambiarEstadoUnidad del frontend).
const TRANSICIONES = {
  disponible: ['prestada', 'mantenimiento', 'baja'],
  prestada: ['disponible', 'mantenimiento'],
  mantenimiento: ['disponible', 'baja'],
  baja: []
};

const texto = (v) => String(v ?? '').trim();
const norm = (v) => texto(v).toLowerCase();

/* ------------------------- validaciones ------------------------- */

function validarCondiciones(c = {}) {
  const dias = Number(c.diasMaximos);
  const penalidad = Number(c.penalidadDia);
  const errores = {};
  if (!Number.isInteger(dias) || dias < 1 || dias > 60) errores.diasMaximos = 'Ingresa un número entero entre 1 y 60.';
  if (Number.isNaN(penalidad) || penalidad < 0) errores.penalidadDia = 'Ingresa un monto válido (0 o más).';
  return {
    errores,
    valor: {
      diasMaximos: dias,
      requiereDocente: Boolean(c.requiereDocente),
      renovable: Boolean(c.renovable),
      penalidadDia: penalidad
    }
  };
}

async function validarEquipo(d, idActual = null) {
  const errores = {};
  if (!texto(d.nombre)) errores.nombre = 'El nombre es obligatorio.';
  if (!CATEGORIAS.includes(d.categoria)) errores.categoria = 'Selecciona una categoría válida.';
  if (!texto(d.marca)) errores.marca = 'La marca es obligatoria.';
  if (!texto(d.modelo)) errores.modelo = 'El modelo es obligatorio.';
  if (texto(d.descripcion).length > 400) errores.descripcion = 'La descripción admite máximo 400 caracteres.';
  if (d.accesorios !== undefined && !Array.isArray(d.accesorios)) errores.accesorios = 'Los accesorios deben ser una lista.';

  const cond = validarCondiciones(d.condiciones);
  Object.assign(errores, cond.errores);

  if (!errores.marca && !errores.modelo) {
    const todos = await Equipo.findAll({ attributes: ['id', 'marca', 'modelo'] });
    const repetido = todos.some(
      (e) => e.id !== idActual && norm(e.marca) === norm(d.marca) && norm(e.modelo) === norm(d.modelo)
    );
    if (repetido) throw new HttpError(409, 'Ya existe un equipo con esta marca y modelo.');
  }

  if (Object.keys(errores).length) throw new HttpError(400, 'Datos inválidos.', errores);
  return cond.valor;
}

function datosEquipo(d, condiciones) {
  return {
    nombre: texto(d.nombre),
    marca: texto(d.marca),
    modelo: texto(d.modelo),
    categoria: d.categoria,
    descripcion: texto(d.descripcion),
    imagenUrl: texto(d.imagenUrl),
    accesorios: (d.accesorios || []).map(texto).filter(Boolean),
    condiciones
  };
}

async function siguienteIdEquipo() {
  const ids = (await Equipo.findAll({ attributes: ['id'] })).map((e) => e.id);
  const max = ids.reduce((m, id) => Math.max(m, Number(String(id).replace(/\D/g, '')) || 0), 0);
  return `EQ-${String(max + 1).padStart(3, '0')}`;
}

/* ------------------------- equipos ------------------------- */

const listarEquipos = async ({ categoria, q } = {}) => {
  const where = {};
  if (categoria) where.categoria = categoria;
  if (q) {
    const like = { [Op.iLike]: `%${q}%` };
    where[Op.or] = [{ nombre: like }, { marca: like }, { modelo: like }];
  }
  return Equipo.findAll({ where, order: [['id', 'ASC']] });
};

const obtenerEquipo = async (id) => {
  const equipo = await Equipo.findByPk(id, { include: [{ model: Unidad, as: 'unidades' }] });
  if (!equipo) throw new HttpError(404, 'Equipo no encontrado.');
  return equipo;
};

const crearEquipo = async (d) => {
  const condiciones = await validarEquipo(d);
  const id = await siguienteIdEquipo();
  return Equipo.create({ id, ...datosEquipo(d, condiciones) });
};

const actualizarEquipo = async (id, d) => {
  const equipo = await Equipo.findByPk(id);
  if (!equipo) throw new HttpError(404, 'Equipo no encontrado.');
  const condiciones = await validarEquipo({ ...equipo.toJSON(), ...d }, id);
  return equipoRepository.updateInstance(equipo,datosEquipo({ ...equipo.toJSON(), ...d }, condiciones));
};

const eliminarEquipo = async (id) => {
  const equipo = await Equipo.findByPk(id);

  if (!equipo) {
    throw new HttpError(404, 'Equipo no encontrado.');
  }

  const prestadas = await Unidad.count({
    where: { equipoId: id, estado: 'prestada' }
  });

  if (prestadas > 0) {
    throw new HttpError(409, 'No se puede eliminar un equipo con unidades actualmente prestadas.');
  }

  const solicitudes = await Solicitud.count({
    where: { equipoId: id }
  });

  const reservas = await Reserva.count({
    where: { equipoId: id }
  });

  if (solicitudes + reservas > 0) {
    throw new HttpError(
      409,
      'No se puede eliminar: el equipo tiene un historial de solicitudes o reservas.'
    );
  }

  await sequelize.transaction(async (t) => {
    await Unidad.destroy({
      where: { equipoId: id },
      transaction: t
    });

    await equipoRepository.destroyInstance(equipo,{ transaction: t });
  });
};

/* ------------------------- unidades ------------------------- */

const listarUnidades = async ({ equipoId, estado } = {}) => {
  const where = {};
  if (equipoId) where.equipoId = equipoId;
  if (estado) {
    if (!ESTADOS.includes(estado)) throw new HttpError(400, 'Estado inválido.');
    where.estado = estado;
  }
  return Unidad.findAll({ where, order: [['codigo', 'ASC']] });
};

const agregarUnidad = async ({ codigo, equipoId, ubicacion, estado, motivoEstado }) => {
  const errores = {};
  const cod = texto(codigo).toUpperCase();
  if (!cod) errores.codigo = 'El código es obligatorio.';
  if (!texto(ubicacion)) errores.ubicacion = 'La ubicación es obligatoria.';
  if (estado && !['disponible', 'mantenimiento'].includes(estado)) {
    errores.estado = 'Una unidad nueva solo puede ser disponible o mantenimiento.';
  }
  if (Object.keys(errores).length) throw new HttpError(400, 'Datos inválidos.', errores);

  if (!(await Equipo.findByPk(equipoId))) throw new HttpError(404, 'Equipo no encontrado.');
  if (await Unidad.findByPk(cod)) throw new HttpError(409, `El código de inventario ${cod} ya existe.`);

  return Unidad.create({
    codigo: cod,
    equipoId,
    ubicacion: texto(ubicacion),
    estado: estado || 'disponible',
    motivoEstado: texto(motivoEstado) || 'Alta inicial en inventario'
  });
};

const cambiarEstadoUnidad = async (codigo, estado, motivoEstado = '') => {
  if (!ESTADOS.includes(estado)) throw new HttpError(400, 'Estado inválido.');
  const unidad = await Unidad.findByPk(codigo);
  if (!unidad) throw new HttpError(404, 'Unidad no encontrada.');
  if (unidad.estado === 'baja') throw new HttpError(409, 'Una unidad dada de baja no puede volver a usarse.');
  if (!TRANSICIONES[unidad.estado].includes(estado)) {
    throw new HttpError(409, `No se puede pasar de "${unidad.estado}" a "${estado}".`);
  }
  return unidadRepository.updateInstance(unidad,{ estado, motivoEstado: texto(motivoEstado) });
};

const eliminarUnidad = async (codigo) => {
  const unidad = await Unidad.findByPk(codigo);
  if (!unidad) throw new HttpError(404, 'Unidad no encontrada.');
  if (unidad.estado === 'prestada') throw new HttpError(409, 'No se puede eliminar: la unidad tiene un préstamo vigente.');
  const asignada = await Solicitud.count({ where: { unidadCodigo: codigo, estado: ['aprobada', 'entregada'] } });
  if (asignada > 0) throw new HttpError(409, 'No se puede eliminar: la unidad está asignada a una solicitud.');
  await unidadRepository.destroyInstance(unidad);
};

/* ------------------------- resumen (contadores) ------------------------- */

const resumenInventario = async () => {
  const filas = await Unidad.findAll({
    attributes: ['equipoId', 'estado', [sequelize.fn('COUNT', sequelize.col('codigo')), 'total']],
    group: ['equipoId', 'estado'],
    raw: true
  });
  const resumen = {};
  for (const f of filas) {
    resumen[f.equipoId] ??= { disponible: 0, prestada: 0, mantenimiento: 0, baja: 0 };
    resumen[f.equipoId][f.estado] = Number(f.total);
  }
  return resumen;
};

export default {
  listarEquipos, obtenerEquipo, crearEquipo, actualizarEquipo, eliminarEquipo,
  listarUnidades, agregarUnidad, cambiarEstadoUnidad, eliminarUnidad, resumenInventario
};
