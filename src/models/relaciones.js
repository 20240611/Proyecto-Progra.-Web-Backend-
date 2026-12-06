import Equipo from './equipo.js';
import Unidad from './unidad.js';
import Usuario from './usuario.js';
import Solicitud from './solicitud.js';
import Reserva from './reserva.js';

// Equipo - Unidad
Equipo.hasMany(Unidad, { foreignKey: 'equipoId', as: 'unidades', onDelete: 'CASCADE' });
Unidad.belongsTo(Equipo, { foreignKey: 'equipoId', as: 'equipo' });

// Usuario - Solicitud
Usuario.hasMany(Solicitud, { foreignKey: 'estudianteId', as: 'solicitudes' });
Solicitud.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'estudiante' });

// Equipo - Solicitud
Equipo.hasMany(Solicitud, { foreignKey: 'equipoId', as: 'solicitudes', onDelete: 'RESTRICT' });
Solicitud.belongsTo(Equipo, { foreignKey: 'equipoId', as: 'equipo', onDelete: 'RESTRICT' });

// Usuario - Reserva
Usuario.hasMany(Reserva, { foreignKey: 'estudianteId', as: 'reservas' });
Reserva.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'usuario' });

// Equipo - Reserva
Equipo.hasMany(Reserva, { foreignKey: 'equipoId', as: 'reservas', onDelete: 'RESTRICT' });
Reserva.belongsTo(Equipo, { foreignKey: 'equipoId', as: 'equipoRelacionado', onDelete: 'RESTRICT' });

// Solicitud - Reserva
Solicitud.hasOne(Reserva, { foreignKey: 'solicitudId', as: 'reserva', onDelete: 'SET NULL' });
Reserva.belongsTo(Solicitud, { foreignKey: 'solicitudId', as: 'solicitud', onDelete: 'SET NULL' });

export { Equipo, Unidad, Usuario, Solicitud, Reserva };