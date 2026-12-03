import Equipo from './equipo.js';
import Unidad from './unidad.js';
import Usuario from './usuario.js';
import Solicitud from './solicitud.js';
import Reserva from './reserva.js';

Equipo.hasMany(Unidad, { foreignKey: 'equipoId', as: 'unidades', onDelete: 'CASCADE' });
Unidad.belongsTo(Equipo, { foreignKey: 'equipoId', as: 'equipo' });

Usuario.hasMany(Solicitud, { foreignKey: 'estudianteId', as: 'solicitudes' });
Solicitud.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'estudiante' });
Solicitud.belongsTo(Equipo, { foreignKey: 'equipoId', as: 'equipo', constraints: false });

Usuario.hasMany(Reserva, { foreignKey: 'estudianteId', as: 'reservas' });
Reserva.belongsTo(Usuario, { foreignKey: 'estudianteId', as: 'usuario' });

export { Equipo, Unidad, Usuario, Solicitud, Reserva };
