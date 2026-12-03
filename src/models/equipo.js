import sequelize from '../config/database.js';
import { DataTypes } from 'sequelize';

const Equipo = sequelize.define('equipo', {
  id: {
    type: DataTypes.STRING,          // 'EQ-001', igual que el frontend
    primaryKey: true
  },
  nombre: { type: DataTypes.STRING, allowNull: false },
  marca: { type: DataTypes.STRING, allowNull: false },
  modelo: { type: DataTypes.STRING, allowNull: false },
  categoria: { type: DataTypes.STRING, allowNull: false },
  descripcion: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  imagenUrl: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
  accesorios: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
  condiciones: {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: { diasMaximos: 3, requiereDocente: false, renovable: false, penalidadDia: 10 }
  }
}, { tableName: 'equipos' });

export default Equipo;
