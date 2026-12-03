import sequelize from '../config/database.js';
import { DataTypes } from 'sequelize';

export const ESTADOS_RESERVA = ['Confirmada', 'En espera', 'Completada', 'Cancelada'];

// Misma forma que el módulo de reservas del frontend (reservasH6)
const Reserva = sequelize.define('reserva', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  equipoId: { type: DataTypes.STRING, allowNull: false },
  equipo: { type: DataTypes.STRING, allowNull: false },          // nombre del equipo
  estudianteId: { type: DataTypes.STRING, allowNull: false },
  estudiante: { type: DataTypes.STRING, allowNull: false },      // nombre
  estudianteCorreo: { type: DataTypes.STRING, allowNull: false },
  inicio: { type: DataTypes.DATEONLY, allowNull: false },
  fin: { type: DataTypes.DATEONLY, allowNull: false },
  estado: { type: DataTypes.STRING, allowNull: false, validate: { isIn: [ESTADOS_RESERVA] } },
  solicitudId: { type: DataTypes.STRING }
}, { tableName: 'reservas' });

export default Reserva;
