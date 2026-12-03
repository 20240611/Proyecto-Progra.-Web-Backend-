import sequelize from '../config/database.js';
import { DataTypes } from 'sequelize';

export const ESTADOS_SOLICITUD = ['enviada', 'lista_espera', 'aprobada', 'rechazada', 'entregada', 'devuelta', 'cancelada'];

const Solicitud = sequelize.define('solicitud', {
  id: { type: DataTypes.STRING, primaryKey: true },             // 'SOL-101'
  codigoPrestamo: { type: DataTypes.STRING, unique: true },     // 'PRE-2026-0001' (al entregar)
  tipo: { type: DataTypes.STRING, allowNull: false, defaultValue: 'solicitud', validate: { isIn: [['solicitud', 'reserva']] } },
  estudianteId: { type: DataTypes.STRING, allowNull: false },
  equipoId: { type: DataTypes.STRING, allowNull: false },
  unidadCodigo: { type: DataTypes.STRING },
  fechaInicio: { type: DataTypes.DATEONLY, allowNull: false },
  fechaFin: { type: DataTypes.DATEONLY, allowNull: false },
  curso: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
  motivo: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  estado: { type: DataTypes.STRING, allowNull: false, defaultValue: 'enviada', validate: { isIn: [ESTADOS_SOLICITUD] } },
  motivoResolucion: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  creadoEn: { type: DataTypes.DATEONLY, allowNull: false },
  entrega: { type: DataTypes.JSONB },       // { fecha, accesoriosEntregados[], observaciones }
  devolucion: { type: DataTypes.JSONB },    // { fecha, estadoRetorno, accesoriosDevueltos[], observaciones, diasRetraso, penalidad }
  renovaciones: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] }
}, { tableName: 'solicitudes', timestamps: false });

export default Solicitud;
