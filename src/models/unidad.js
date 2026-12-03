import sequelize from '../config/database.js';
import { DataTypes } from 'sequelize';

export const ESTADOS = ['disponible', 'prestada', 'mantenimiento', 'baja'];

const Unidad = sequelize.define('unidad', {
  codigo: {
    type: DataTypes.STRING,          // 'INV-OSC-0042'
    primaryKey: true
  },
  equipoId: { type: DataTypes.STRING, allowNull: false },
  ubicacion: { type: DataTypes.STRING, allowNull: false },
  estado: {
    type: DataTypes.ENUM(...ESTADOS),
    allowNull: false,
    defaultValue: 'disponible'
  },
  motivoEstado: { type: DataTypes.STRING, allowNull: false, defaultValue: '' }
}, { tableName: 'unidades' });

export default Unidad;
