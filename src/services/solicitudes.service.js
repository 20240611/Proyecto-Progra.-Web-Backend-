import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { Usuario, Equipo, Unidad, Solicitud, Reserva } from '../models/relaciones.js';
import { HttpError } from '../utils/httpError.js';
import { hoy, esFecha, diasEntre, sumarDias } from '../utils/fechas.js';
import RepositoryBase from '../repositories/RepositoryBase.js';

const usuarioRepository = new RepositoryBase(Usuario);
const equipoRepository = new RepositoryBase(Equipo);
const unidadRepository = new RepositoryBase(Unidad);
const solicitudRepository = new RepositoryBase(Solicitud);
const reservaRepository = new RepositoryBase(Reserva);

const DIAS_ANTICIPACION = 2;
const ACTIVAS = ['enviada', 'lista_espera', 'aprobada', 'entregada'];
const ESTADOS_RETORNO = ['sin', 'danado', 'faltante'];

const texto = (v) => String(v ?? '').trim();
const lista = (v) => (Array.isArray(v) ? v.map(texto).filter(Boolean) : []);

/* ---------------- utilidades compartidas ---------------- */

export async function unidadesLibresEnRango(
  equipoId,
  inicio,
  fin,
  { excluirSolicitudId, excluirReservaId, transaction } = {}
) {
  const unidades = await unidadRepository.findAll({
    where: {
      equipoId,
      estado: { [Op.notIn]: ['baja', 'mantenimiento'] }
    },
    transaction,
    order: [['codigo', 'ASC']]
  });

  const whereSol = {
    equipoId,
    estado: { [Op.in]: ['aprobada', 'entregada'] },
    fechaInicio: { [Op.lte]: fin },
    [Op.or]: [
      { fechaFin: { [Op.gte]: inicio } },
      { estado: 'entregada', fechaFin: { [Op.lt]: hoy() } }
    ]
  };

  if (excluirSolicitudId) {
    whereSol.id = { [Op.ne]: excluirSolicitudId };
  }

  const ocupantes = await solicitudRepository.findAll({
    where: whereSol,
    transaction
  });

  const ocupados = new Set(
    ocupantes.map((s) => s.unidadCodigo).filter(Boolean)
  );

  const whereRes = {
    equipoId,
    estado: 'Confirmada',
    solicitudId: null,
    inicio: { [Op.lte]: fin },
    fin: { [Op.gte]: inicio }
  };

  if (excluirReservaId) {
    whereRes.id = { [Op.ne]: excluirReservaId };
  }

  const reservasSinUnidad = await reservaRepository.count({
    where: whereRes,
    transaction
  });

  const prestadasConSolicitud = new Set(
    (await solicitudRepository.findAll({
      where: { equipoId, estado: 'entregada' },
      attributes: ['unidadCodigo'],
      raw: true,
      transaction
    }))
      .map((s) => s.unidadCodigo)
      .filter(Boolean)
  );

  return unidades
    .filter(
      (u) =>
        !ocupados.has(u.codigo) &&
        (u.estado !== 'prestada' ||
          prestadasConSolicitud.has(u.codigo))
    )
    .slice(reservasSinUnidad);
}

async function obtenerSolicitud(id, opciones = {}) {
  const sol = await solicitudRepository.findByPk(id, opciones);

  if (!sol) {
    throw new HttpError(404, 'Solicitud no encontrada.');
  }

  return sol;
}

function exigirEstado(sol, permitidos, accion) {
  if (!permitidos.includes(sol.estado)) {
    throw new HttpError(
      409,
      `No se puede ${accion}: la solicitud está en estado "${sol.estado}".`
    );
  }
}

function exigirSinDeuda(usuario, mensaje) {
  if (usuario && usuario.deuda > 0) {
    throw new HttpError(
      409,
      `${mensaje} deuda pendiente de S/ ${usuario.deuda.toFixed(2)}.`
    );
  }
}

export async function siguienteId() {
  const ids = (
    await solicitudRepository.findAll({
      attributes: ['id'],
      raw: true
    })
  ).map((s) => s.id);

  const max = ids.reduce(
    (m, id) => Math.max(
      m,
      Number(String(id).replace(/\D/g, '')) || 0
    ),
    100
  );

  return `SOL-${max + 1}`;
}

async function siguienteCodigoPrestamo(t) {
  const anio = hoy().slice(0, 4);

  const codigos = (
    await solicitudRepository.findAll({
      where: {
        codigoPrestamo: { [Op.ne]: null }
      },
      attributes: ['codigoPrestamo'],
      raw: true,
      transaction: t
    })
  )
    .map((s) => s.codigoPrestamo)
    .filter((c) => c.startsWith(`PRE-${anio}-`));

  const max = codigos.reduce(
    (m, c) => Math.max(m, Number(c.split('-')[2]) || 0),
    0
  );

  return `PRE-${anio}-${String(max + 1).padStart(4, '0')}`;
}

/* ---------------- consultas ---------------- */

const listar = async (
  sesion,
  { estado, equipoId, tipo, estudianteId, unidadCodigo } = {}
) => {
  const where = {};

  if (sesion.rol === 'estudiante') {
    where.estudianteId = sesion.id;
  } else if (estudianteId) {
    where.estudianteId = estudianteId;
  }

  if (estado) where.estado = estado.split(',');
  if (equipoId) where.equipoId = equipoId;
  if (tipo) where.tipo = tipo;
  if (unidadCodigo) where.unidadCodigo = unidadCodigo;

  return solicitudRepository.findAll({
    where,
    order: [['creadoEn', 'DESC'], ['id', 'DESC']]
  });
};

const obtener = async (id, sesion) => {
  const sol = await obtenerSolicitud(id);

  if (
    sesion.rol === 'estudiante' &&
    sol.estudianteId !== sesion.id
  ) {
    throw new HttpError(
      403,
      'No tienes permisos para esta operación.'
    );
  }

  return sol;
};

// Búsqueda por código de préstamo
const obtenerPorCodigoPrestamo = async (codigo) => {
  const sol = await solicitudRepository.findOneBy({
    where: {
      codigoPrestamo: texto(codigo).toUpperCase()
    }
  });

  if (!sol) {
    throw new HttpError(
      404,
      'No encontramos un préstamo con ese código.'
    );
  }

  return sol;
};

const unidadesLibres = async ({
  equipoId,
  fechaInicio,
  fechaFin
}) => {
  if (
    !equipoId ||
    !esFecha(fechaInicio) ||
    !esFecha(fechaFin) ||
    fechaInicio > fechaFin
  ) {
    throw new HttpError(
      400,
      'Indica equipoId, fechaInicio y fechaFin válidos (YYYY-MM-DD).'
    );
  }

  return unidadesLibresEnRango(
    equipoId,
    fechaInicio,
    fechaFin
  );
};

const contadores = async () => {
  const h = hoy();

  const [
    pendientes,
    vigentes,
    vencidos,
    vencenHoy,
    listaEspera,
    disponibles,
    mantenimiento
  ] = await Promise.all([
    solicitudRepository.count({
      where: { estado: 'enviada' }
    }),

    solicitudRepository.count({
      where: { estado: 'entregada' }
    }),

    solicitudRepository.count({
      where: {
        estado: 'entregada',
        fechaFin: { [Op.lt]: h }
      }
    }),

    solicitudRepository.count({
      where: {
        estado: 'entregada',
        fechaFin: h
      }
    }),

    solicitudRepository.count({
      where: { estado: 'lista_espera' }
    }),

    unidadRepository.count({
      where: { estado: 'disponible' }
    }),

    unidadRepository.count({
      where: { estado: 'mantenimiento' }
    })
  ]);

  return {
    pendientes,
    vigentes,
    vencidos,
    vencenHoy,
    listaEspera,
    disponibles,
    mantenimiento
  };
};

/* ---------------- flujo de la solicitud ---------------- */

const crear = async (d, sesion) => {
  const estudianteId =
    sesion.rol === 'estudiante'
      ? sesion.id
      : d.estudianteId;

  const estudiante =
    await usuarioRepository.findByPk(estudianteId);

  if (!estudiante || estudiante.rol !== 'estudiante') {
    throw new HttpError(404, 'Estudiante no encontrado.');
  }

  if (estudiante.estado === 'bloqueado') {
    throw new HttpError(
      403,
      `Cuenta bloqueada: ${estudiante.motivoBloqueo || 'Incumplimiento registrado.'}`
    );
  }

  exigirSinDeuda(
    estudiante,
    'Operación bloqueada: tienes una'
  );

  // Si viene de una reserva confirmada, se toman sus datos
  let reserva = null;
  let { equipoId, fechaInicio, fechaFin } = d;

  if (d.reservaId) {
    reserva = await reservaRepository.findByPk(d.reservaId);

    if (!reserva || reserva.estudianteId !== estudianteId) {
      throw new HttpError(404, 'Reserva no encontrada.');
    }

    if (
      reserva.estado !== 'Confirmada' ||
      reserva.solicitudId
    ) {
      throw new HttpError(
        409,
        'La reserva no puede convertirse en solicitud.'
      );
    }

    const dias = diasEntre(hoy(), reserva.inicio);

    if (dias < 0 || dias > DIAS_ANTICIPACION) {
      throw new HttpError(
        409,
        `Solo puedes solicitar la reserva hasta ${DIAS_ANTICIPACION} días antes de su inicio.`
      );
    }

    equipoId = reserva.equipoId;
    fechaInicio = reserva.inicio;
    fechaFin = reserva.fin;
  }

  const errores = {};

  if (!texto(d.curso)) {
    errores.curso = 'El curso es obligatorio.';
  }

  if (!texto(d.motivo)) {
    errores.motivo = 'El motivo es obligatorio.';
  }

  if (!esFecha(fechaInicio)) {
    errores.fechaInicio = 'Fecha de inicio inválida.';
  }

  if (!esFecha(fechaFin)) {
    errores.fechaFin = 'Fecha de fin inválida.';
  }

  if (!errores.fechaInicio && fechaInicio < hoy()) {
    errores.fechaInicio =
      'La fecha de inicio no puede ser anterior a hoy.';
  }

  if (
    !errores.fechaInicio &&
    !errores.fechaFin &&
    fechaFin < fechaInicio
  ) {
    errores.fechaFin =
      'La fecha de fin no puede ser anterior al inicio.';
  }

  const equipo = equipoId
    ? await equipoRepository.findByPk(equipoId)
    : null;

  if (!equipo) {
    throw new HttpError(404, 'Equipo no encontrado.');
  }

  if (!errores.fechaInicio && !errores.fechaFin) {
    const dias = diasEntre(fechaInicio, fechaFin) + 1;

    if (dias > equipo.condiciones.diasMaximos) {
      errores.fechaFin =
        `Este equipo se presta máximo ${equipo.condiciones.diasMaximos} días.`;
    }
  }

  if (Object.keys(errores).length) {
    throw new HttpError(400, 'Datos inválidos.', errores);
  }

  const repetida = await solicitudRepository.count({
    where: {
      estudianteId,
      equipoId,
      estado: ACTIVAS,
      fechaInicio: { [Op.lte]: fechaFin },
      fechaFin: { [Op.gte]: fechaInicio }
    }
  });

  if (repetida > 0) {
    throw new HttpError(
      409,
      'Ya tienes una solicitud vigente de este equipo en esas fechas.'
    );
  }

  const libres = await unidadesLibresEnRango(
    equipoId,
    fechaInicio,
    fechaFin,
    { excluirReservaId: reserva?.id }
  );

  const id = await siguienteId();

  return sequelize.transaction(async (t) => {
    const sol = await solicitudRepository.create({
      id,
      tipo: reserva ? 'reserva' : 'solicitud',
      estudianteId,
      equipoId,
      fechaInicio,
      fechaFin,
      curso: texto(d.curso),
      motivo: texto(d.motivo),
      estado: reserva || libres.length > 0
        ? 'enviada'
        : 'lista_espera',
      creadoEn: hoy()
    }, {
      transaction: t
    });

    if (reserva) {
      await reservaRepository.updateInstance(
        reserva,
        { solicitudId: id },
        { transaction: t }
      );
    }

    return sol;
  });
};

const aprobar = async (id, { unidadCodigo, motivo } = {}) => {
  return sequelize.transaction(async (t) => {
    const sol = await obtenerSolicitud(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    exigirSinDeuda(
      await usuarioRepository.findByPk(sol.estudianteId, {
        transaction: t
      }),
      'No se puede aprobar: el estudiante tiene'
    );

    exigirEstado(
      sol,
      ['enviada', 'lista_espera'],
      'aprobar'
    );

    if (!unidadCodigo) {
      throw new HttpError(
        400,
        'Debe asignar una unidad disponible.'
      );
    }

    let reservaAsociada = await reservaRepository.findOneBy({
      where: { solicitudId: sol.id },
      transaction: t
    });

    if (!reservaAsociada) {
      reservaAsociada = await reservaRepository.findOneBy({
        where: {
          equipoId: sol.equipoId,
          estudianteId: sol.estudianteId,
          estado: 'Confirmada',
          solicitudId: null,
          inicio: { [Op.lte]: sol.fechaFin },
          fin: { [Op.gte]: sol.fechaInicio }
        },
        transaction: t
      });
    }

    const libres = await unidadesLibresEnRango(
      sol.equipoId,
      sol.fechaInicio,
      sol.fechaFin,
      {
        excluirSolicitudId: sol.id,
        excluirReservaId: reservaAsociada?.id,
        transaction: t
      }
    );

    if (!libres.some((u) => u.codigo === unidadCodigo)) {
      throw new HttpError(
        409,
        'La unidad indicada no está disponible para esas fechas.'
      );
    }

    if (reservaAsociada && !reservaAsociada.solicitudId) {
      await reservaRepository.updateInstance(
        reservaAsociada,
        { solicitudId: sol.id },
        { transaction: t }
      );
    }

    return solicitudRepository.updateInstance(
      sol,
      {
        estado: 'aprobada',
        unidadCodigo,
        motivoResolucion: texto(motivo) || 'Aprobada'
      },
      { transaction: t }
    );
  });
};

const rechazar = async (id, { motivo } = {}) => {
  if (texto(motivo).length < 5) {
    throw new HttpError(
      400,
      'Debe indicar el motivo del rechazo.'
    );
  }

  const sol = await obtenerSolicitud(id);

  exigirEstado(
    sol,
    ['enviada', 'lista_espera'],
    'rechazar'
  );

  return solicitudRepository.updateInstance(sol, {
    estado: 'rechazada',
    motivoResolucion: texto(motivo)
  });
};

// Promover reservas en espera cuando se libera disponibilidad
async function promoverReservasEspera(equipoId, t) {
  const espera = await reservaRepository.findAll({
    where: {
      equipoId,
      estado: 'En espera'
    },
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
    const sol = await obtenerSolicitud(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (
      sesion.rol === 'estudiante' &&
      sol.estudianteId !== sesion.id
    ) {
      throw new HttpError(
        403,
        'No tienes permisos para esta operación.'
      );
    }

    exigirEstado(
      sol,
      ['enviada', 'lista_espera', 'aprobada'],
      'cancelar'
    );

    const res = await solicitudRepository.updateInstance(
      sol,
      {
        estado: 'cancelada',
        motivoResolucion: 'Cancelada por el usuario'
      },
      { transaction: t }
    );

    await promoverReservasEspera(sol.equipoId, t);

    return res;
  });
};

const entregar = async (
  id,
  { accesoriosEntregados, observaciones, fechaEntrega } = {}
) => {
  if (
    fechaEntrega !== undefined &&
    !esFecha(fechaEntrega)
  ) {
    throw new HttpError(
      400,
      'Fecha de entrega inválida.'
    );
  }

  return sequelize.transaction(async (t) => {
    const sol = await obtenerSolicitud(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    exigirEstado(
      sol,
      ['aprobada'],
      'registrar la entrega'
    );

    const unidad = await unidadRepository.findByPk(
      sol.unidadCodigo,
      {
        transaction: t,
        lock: t.LOCK.UPDATE
      }
    );

    if (!unidad || unidad.estado !== 'disponible') {
      throw new HttpError(
        409,
        'La unidad asignada no está disponible para entrega.'
      );
    }

    const codigoPrestamo = await siguienteCodigoPrestamo(t);

    await unidadRepository.updateInstance(
      unidad,
      {
        estado: 'prestada',
        motivoEstado: `Préstamo ${codigoPrestamo}`
      },
      { transaction: t }
    );

    return solicitudRepository.updateInstance(
      sol,
      {
        estado: 'entregada',
        codigoPrestamo,
        entrega: {
          fecha: fechaEntrega || hoy(),
          accesoriosEntregados: lista(accesoriosEntregados),
          observaciones: texto(observaciones) || 'Sin observaciones.'
        }
      },
      { transaction: t }
    );
  });
};

const devolver = async (
  id,
  {
    fechaDevolucion,
    estadoRetorno,
    accesoriosDevueltos,
    observaciones
  } = {}
) => {
  const fecha = fechaDevolucion || hoy();

  if (!esFecha(fecha)) {
    throw new HttpError(
      400,
      'Fecha de devolución inválida.'
    );
  }

  const retorno = estadoRetorno || 'sin';

  if (!ESTADOS_RETORNO.includes(retorno)) {
    throw new HttpError(
      400,
      'Estado de retorno inválido (sin, danado, faltante).'
    );
  }

  const resultado = await sequelize.transaction(async (t) => {
    const sol = await obtenerSolicitud(id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    exigirEstado(
      sol,
      ['entregada'],
      'registrar la devolución'
    );

    const equipo = await equipoRepository.findByPk(
      sol.equipoId,
      { transaction: t }
    );

    const penalidadDia = Number(
      equipo?.condiciones?.penalidadDia ?? 10
    );

    const diasRetraso = Math.max(
      0,
      diasEntre(sol.fechaFin, fecha)
    );

    const penalidad = diasRetraso * penalidadDia;

    const unidad = await unidadRepository.findByPk(
      sol.unidadCodigo,
      { transaction: t }
    );

    if (unidad) {
      await unidadRepository.updateInstance(
        unidad,
        {
          estado: retorno === 'sin'
            ? 'disponible'
            : 'mantenimiento',
          motivoEstado:
            texto(observaciones) ||
            `Retorno de ${sol.codigoPrestamo}`
        },
        { transaction: t }
      );
    }

    if (penalidad > 0) {
      const estudiante = await usuarioRepository.findByPk(
        sol.estudianteId,
        {
          transaction: t,
          lock: t.LOCK.UPDATE
        }
      );

      if (estudiante) {
        await usuarioRepository.updateInstance(
          estudiante,
          { deuda: estudiante.deuda + penalidad },
          { transaction: t }
        );
      }
    }

    await reservaRepository.updateWhere(
      { estado: 'Completada' },
      {
        where: { solicitudId: sol.id },
        transaction: t
      }
    );

    return solicitudRepository.updateInstance(
      sol,
      {
        estado: 'devuelta',
        devolucion: {
          fecha,
          estadoRetorno: retorno,
          accesoriosDevueltos: lista(accesoriosDevueltos),
          observaciones: texto(observaciones),
          diasRetraso,
          penalidad
        }
      },
      { transaction: t }
    );
  });

  // Después de confirmar la devolución, promover la espera.
  try {
    await sequelize.transaction(async (t) => {
      await promoverReservasEspera(resultado.equipoId, t);
    });
  } catch (err) {
    console.error(
      'No se pudo promover la lista de espera:',
      err.message
    );
  }

  return resultado;
};

const renovar = async (id, { nuevaFechaFin } = {}) => {
  const sol = await obtenerSolicitud(id);

  exigirEstado(sol, ['entregada'], 'renovar');

  if (
    !esFecha(nuevaFechaFin) ||
    nuevaFechaFin <= sol.fechaFin
  ) {
    throw new HttpError(
      400,
      'La nueva fecha de fin debe ser posterior a la actual.'
    );
  }

  const equipo = await equipoRepository.findByPk(
    sol.equipoId
  );

  if (!equipo?.condiciones?.renovable) {
    throw new HttpError(
      409,
      'Este equipo no admite renovaciones.'
    );
  }

  const hayEspera = await solicitudRepository.count({
    where: {
      equipoId: sol.equipoId,
      estado: 'lista_espera'
    }
  });

  if (hayEspera > 0) {
    throw new HttpError(
      409,
      'No se puede renovar: existen solicitudes en lista de espera para este equipo.'
    );
  }

  const choque = await solicitudRepository.count({
    where: {
      id: { [Op.ne]: sol.id },
      unidadCodigo: sol.unidadCodigo,
      estado: 'aprobada',
      fechaInicio: { [Op.lte]: nuevaFechaFin },
      fechaFin: { [Op.gte]: sumarDias(sol.fechaFin, 1) }
    }
  });

  if (choque > 0) {
    throw new HttpError(
      409,
      'No se puede renovar: la unidad ya está asignada a otra solicitud en esas fechas.'
    );
  }

  return solicitudRepository.updateInstance(sol, {
    fechaFin: nuevaFechaFin,
    renovaciones: [
      ...(sol.renovaciones || []),
      {
        fechaAnterior: sol.fechaFin,
        nuevaFechaFin,
        fecha: hoy()
      }
    ]
  });
};

export default {
  listar,
  obtener,
  obtenerPorCodigoPrestamo,
  unidadesLibres,
  contadores,
  crear,
  aprobar,
  rechazar,
  cancelar,
  entregar,
  devolver,
  renovar
};