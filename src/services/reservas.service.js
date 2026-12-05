import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Usuario, Equipo, Reserva, Solicitud } from '../models/relaciones.js';
import { unidadesLibresEnRango, siguienteId } from './solicitudes.service.js';
import { HttpError } from '../utils/httpError.js';
import { hoy, esFecha } from '../utils/fechas.js';

const VIGENTES = ['Confirmada', 'En espera'];

const listar = async (sesion, { estado, equipoId } = {}) => {
  const where = {};
  if (sesion.rol === 'estudiante') where.estudianteId = sesion.id;
  if (estado) where.estado = estado.split(',');
  if (equipoId) where.equipoId = equipoId;
  return Reserva.findAll({ where, order: [['id', 'ASC']] });
};

// Reservas "En espera" con su posición en la cola (por equipo y fechas que se cruzan)
const listaEspera = async () => {
  const espera = await Reserva.findAll({ where: { estado: 'En espera' }, order: [['id', 'ASC']] });
  return espera.map((r) => ({
    ...r.toJSON(),
    posicion: espera.filter((o) => o.equipoId === r.equipoId && o.id < r.id && o.inicio <= r.fin && o.fin >= r.inicio).length + 1
  }));
};

const crear = async ({ equipoId, inicio, fin } = {}, sesion) => {
  const estudiante = await Usuario.findByPk(sesion.id);
  if (!estudiante || estudiante.rol !== 'estudiante') throw new HttpError(403, 'Debes iniciar sesión como estudiante para reservar.');
  if (estudiante.deuda > 0) throw new HttpError(409, `Operación bloqueada: tienes una deuda pendiente de S/ ${estudiante.deuda.toFixed(2)}.`);

  if (!esFecha(inicio) || !esFecha(fin) || fin < inicio) throw new HttpError(400, 'Rango de fechas inválido.');
  if (inicio < hoy()) throw new HttpError(400, 'La fecha de inicio no puede ser anterior a hoy.');
  const equipo = await Equipo.findByPk(equipoId);
  if (!equipo) throw new HttpError(404, 'Equipo no encontrado.');

  const existe = await Reserva.count({
    where: { equipoId, estudianteId: estudiante.id, estado: VIGENTES, inicio: { [Op.lte]: fin }, fin: { [Op.gte]: inicio } }
  });
  if (existe > 0) throw new HttpError(409, 'Ya tienes una reserva de este equipo en las fechas seleccionadas.');

  const libres = await unidadesLibresEnRango(equipoId, inicio, fin);
  return Reserva.create({
    equipoId,
    equipo: equipo.nombre,
    estudianteId: estudiante.id,
    estudiante: estudiante.nombre,
    estudianteCorreo: estudiante.correo,
    inicio,
    fin,
    estado: libres.length > 0 ? 'Confirmada' : 'En espera',
    solicitudId: null
  });
};

// Cuando se libera un cupo, las reservas en espera pasan a Confirmada por orden de llegada
async function promoverEspera(equipoId, t) {
  const espera = await Reserva.findAll({ where: { equipoId, estado: 'En espera' }, order: [['id', 'ASC']], transaction: t });
  for (const r of espera) {
    const libres = await unidadesLibresEnRango(equipoId, r.inicio, r.fin);
    if (libres.length > 0) await r.update({ estado: 'Confirmada' }, { transaction: t });
  }
}

const cancelar = async (id, sesion) => {
  return sequelize.transaction(async (t) => {
    const reserva = await Reserva.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!reserva) throw new HttpError(404, 'Reserva no encontrada.');
    if (sesion.rol === 'estudiante' && reserva.estudianteId !== sesion.id) throw new HttpError(403, 'No tienes permisos para esta operación.');
    if (!VIGENTES.includes(reserva.estado)) throw new HttpError(409, `No se puede cancelar una reserva "${reserva.estado}".`);
    if (reserva.solicitudId) throw new HttpError(409, 'La reserva ya tiene una solicitud asociada; cancela la solicitud.');

    await reserva.update({ estado: 'Cancelada' }, { transaction: t });
    await promoverEspera(reserva.equipoId, t);
    return reserva;
  });
};

const asignar = async (id, { unidadCodigo, motivo } = {}) => {
  return sequelize.transaction(async (t) => {
    const reserva = await Reserva.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
    if (!reserva) throw new HttpError(404, 'Reserva no encontrada.');
    if (!VIGENTES.includes(reserva.estado) || reserva.solicitudId) {
      throw new HttpError(409, 'Esta reserva no se puede asignar.');
    }

    const estudiante = await Usuario.findByPk(reserva.estudianteId, { transaction: t });
    if (!estudiante) throw new HttpError(404, 'Estudiante no encontrado.');
    if (estudiante.estado === 'bloqueado') throw new HttpError(403, 'La cuenta del estudiante está bloqueada.');
    if (estudiante.deuda > 0) throw new HttpError(409, `El estudiante tiene deuda pendiente de S/ ${estudiante.deuda.toFixed(2)}.`);

    const libres = await unidadesLibresEnRango(reserva.equipoId, reserva.inicio, reserva.fin, { excluirReservaId: reserva.id });
    const codigo = unidadCodigo || libres[0]?.codigo;
    if (!codigo || !libres.some((u) => u.codigo === codigo)) {
      throw new HttpError(409, 'No hay unidades disponibles para asignar en esas fechas.');
    }

    const solId = await siguienteId();
    const sol = await Solicitud.create({
      id: solId,
      tipo: 'reserva',
      estudianteId: reserva.estudianteId,
      equipoId: reserva.equipoId,
      unidadCodigo: codigo,
      fechaInicio: reserva.inicio,
      fechaFin: reserva.fin,
      curso: 'Reserva asignada desde lista de espera',
      motivo: String(motivo || 'Asignada desde lista de espera').trim(),
      estado: 'aprobada',
      motivoResolucion: String(motivo || 'Aprobada desde lista de espera').trim(),
      creadoEn: hoy()
    }, { transaction: t });

    await reserva.update({ estado: 'Confirmada', solicitudId: solId }, { transaction: t });
    return { reserva, solicitud: sol };
  });
};

export default { listar, listaEspera, crear, cancelar, asignar };
