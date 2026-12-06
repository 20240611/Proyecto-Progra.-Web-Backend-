import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Usuario, Equipo, Reserva, Solicitud, Unidad } from '../models/relaciones.js';
import { unidadesLibresEnRango, siguienteId } from './solicitudes.service.js';
import { HttpError } from '../utils/httpError.js';
import { hoy, esFecha } from '../utils/fechas.js';
import RepositoryBase from '../repositories/RepositoryBase.js';

const usuarioRepository = new RepositoryBase(Usuario);
const equipoRepository = new RepositoryBase(Equipo);
const reservaRepository = new RepositoryBase(Reserva);
const solicitudRepository = new RepositoryBase(Solicitud);
const unidadRepository = new RepositoryBase(Unidad);

const VIGENTES = ['Confirmada', 'En espera'];

const listar = async (sesion, { estado, equipoId } = {}) => {
  const where = {};

  if (sesion.rol === 'estudiante') where.estudianteId = sesion.id;
  if (estado) where.estado = estado.split(',');
  if (equipoId) where.equipoId = equipoId;

  return reservaRepository.findAll({
    where,
    order: [['id', 'ASC']]
  });
};

// Reservas "En espera" con su posición en la cola
const listaEspera = async () => {
  const espera = await reservaRepository.findAll({
    where: { estado: 'En espera' },
    order: [['id', 'ASC']]
  });

  return espera.map((r) => ({
    ...r.toJSON(),
    posicion: espera.filter(
      (o) =>
        o.equipoId === r.equipoId &&
        o.id < r.id &&
        o.inicio <= r.fin &&
        o.fin >= r.inicio
    ).length + 1
  }));
};

const crear = async ({ equipoId, inicio, fin } = {}, sesion) => {
  const estudiante = await usuarioRepository.findByPk(sesion.id);

  if (!estudiante || estudiante.rol !== 'estudiante')
    throw new HttpError(403, 'Debes iniciar sesión como estudiante para reservar.');

  if (estudiante.deuda > 0)
    throw new HttpError(409, `Operación bloqueada: tienes una deuda pendiente de S/ ${estudiante.deuda.toFixed(2)}.`);

  if (!esFecha(inicio) || !esFecha(fin) || fin < inicio)
    throw new HttpError(400, 'Rango de fechas inválido.');

  if (inicio < hoy())
    throw new HttpError(400, 'La fecha de inicio no puede ser anterior a hoy.');

  const equipo = await equipoRepository.findByPk(equipoId);

  if (!equipo)
    throw new HttpError(404, 'Equipo no encontrado.');

  const existe = await reservaRepository.count({
    where: {
      equipoId,
      estudianteId: estudiante.id,
      estado: VIGENTES,
      inicio: { [Op.lte]: fin },
      fin: { [Op.gte]: inicio }
    }
  });

  if (existe > 0)
    throw new HttpError(409, 'Ya tienes una reserva de este equipo en las fechas seleccionadas.');

  const libres = await unidadesLibresEnRango(equipoId, inicio, fin);

  return reservaRepository.create({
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

// Cuando se libera un cupo, las reservas en espera
// pasan a Confirmada por orden de llegada
async function promoverEspera(equipoId, t) {
  const espera = await reservaRepository.findAll({
    where: { equipoId, estado: 'En espera' },
    order: [['id', 'ASC']],
    transaction: t
  });

  for (const r of espera) {
    const libres = await unidadesLibresEnRango(
      equipoId,
      r.inicio,
      r.fin,
      { transaction: t }
    );

    if (libres.length > 0) {
      await reservaRepository.updateInstance(
        r,
        { estado: 'Confirmada' },
        { transaction: t }
      );
    }
  }
}

const cancelar = async (id, sesion) => {
  return sequelize.transaction(async (t) => {
    const reserva = await reservaRepository.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (!reserva)
      throw new HttpError(404, 'Reserva no encontrada.');

    if (sesion.rol === 'estudiante' && reserva.estudianteId !== sesion.id)
      throw new HttpError(403, 'No tienes permisos para esta operación.');

    if (!VIGENTES.includes(reserva.estado))
      throw new HttpError(409, `No se puede cancelar una reserva "${reserva.estado}".`);

    if (reserva.solicitudId)
      throw new HttpError(409, 'La reserva ya tiene una solicitud asociada; cancela la solicitud.');

    await reservaRepository.updateInstance(
      reserva,
      { estado: 'Cancelada' },
      { transaction: t }
    );

    await promoverEspera(reserva.equipoId, t);

    return reserva;
  });
};

const asignar = async (id, { unidadCodigo, motivo } = {}) => {
  return sequelize.transaction(async (t) => {
    const reserva = await reservaRepository.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (!reserva)
      throw new HttpError(404, 'Reserva no encontrada.');

    if (!VIGENTES.includes(reserva.estado) || reserva.solicitudId) {
      throw new HttpError(409, 'Esta reserva no se puede asignar.');
    }

    const estudiante = await usuarioRepository.findByPk(
      reserva.estudianteId,
      { transaction: t }
    );

    if (!estudiante)
      throw new HttpError(404, 'Estudiante no encontrado.');

    if (estudiante.estado === 'bloqueado')
      throw new HttpError(403, 'La cuenta del estudiante está bloqueada.');

    if (estudiante.deuda > 0)
      throw new HttpError(409, `El estudiante tiene deuda pendiente de S/ ${estudiante.deuda.toFixed(2)}.`);

    const libres = await unidadesLibresEnRango(
      reserva.equipoId,
      reserva.inicio,
      reserva.fin,
      {
        excluirReservaId: reserva.id,
        transaction: t
      }
    );

    const codigo = unidadCodigo || libres[0]?.codigo;

    if (!codigo || !libres.some((u) => u.codigo === codigo)) {
      throw new HttpError(409, 'No hay unidades disponibles para asignar en esas fechas.');
    }

    const solId = await siguienteId();

    const sol = await solicitudRepository.create({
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

    await reservaRepository.updateInstance(
      reserva,
      {
        estado: 'Confirmada',
        solicitudId: solId
      },
      { transaction: t }
    );

    return { reserva, solicitud: sol };
  });
};

// Ocupación por día de un equipo (máx. 63 días)
// Son solo cifras agregadas, sin datos de otros estudiantes.
async function ocupacion({ equipoId, inicio, fin }) {
  if (
    !equipoId ||
    !esFecha(inicio) ||
    !esFecha(fin) ||
    fin < inicio ||
    Date.parse(fin) - Date.parse(inicio) > 62 * 86400000
  ) {
    throw new HttpError(400, 'Indica un equipo y un rango válido de hasta 63 días.');
  }

  const [capacidad, reservas, solicitudes] = await Promise.all([
    unidadRepository.count({
      where: {
        equipoId,
        estado: ['disponible', 'prestada']
      }
    }),

    reservaRepository.findAll({
      where: {
        equipoId,
        estado: 'Confirmada',
        solicitudId: null,
        inicio: { [Op.lte]: fin },
        fin: { [Op.gte]: inicio }
      }
    }),

    solicitudRepository.findAll({
      where: {
        equipoId,
        estado: ['aprobada', 'entregada'],
        fechaInicio: { [Op.lte]: fin },
        [Op.or]: [
          { fechaFin: { [Op.gte]: inicio } },
          {
            estado: 'entregada',
            fechaFin: { [Op.lt]: hoy() }
          }
        ]
      }
    })
  ]);

  const dias = {};

  for (let t = Date.parse(inicio); t <= Date.parse(fin); t += 86400000) {
    const fecha = new Date(t).toISOString().slice(0, 10);

    const activas = solicitudes.filter(
      (s) =>
        s.fechaInicio <= fecha &&
        (
          s.fechaFin >= fecha ||
          (s.estado === 'entregada' && s.fechaFin < hoy())
        )
    );

    const prestadas = activas.filter(
      (s) => s.estado === 'entregada'
    ).length;

    const reservadas =
      activas.length -
      prestadas +
      reservas.filter(
        (r) => r.inicio <= fecha && fecha <= r.fin
      ).length;

    dias[fecha] = {
      reservadas,
      prestadas,
      libres: Math.max(0, capacidad - reservadas - prestadas)
    };
  }

  return dias;
}

export default {
  ocupacion,
  listar,
  listaEspera,
  crear,
  cancelar,
  asignar
};