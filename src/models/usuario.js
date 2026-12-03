import sequelize from "../config/database.js";
import { DataTypes } from "sequelize";

const Usuario = sequelize.define('usuario', {
  id: { type: DataTypes.STRING, primaryKey: true },            // 'USR-001'
  codigo: { type: DataTypes.STRING, allowNull: false, unique: true },
  nombre: { type: DataTypes.STRING, allowNull: false },
  correo: { type: DataTypes.STRING, allowNull: false, unique: true },
  clave: { type: DataTypes.STRING, allowNull: false },         // hash scrypt, nunca texto plano
  rol: { type: DataTypes.STRING, allowNull: false, validate: { isIn: [['estudiante', 'encargado']] } },
  carrera: { type: DataTypes.STRING },
  ciclo: { type: DataTypes.STRING },
  almacenAsignado: { type: DataTypes.STRING },
  estado: { type: DataTypes.STRING, allowNull: false, defaultValue: 'activo', validate: { isIn: [['activo', 'bloqueado']] } },
  motivoBloqueo: { type: DataTypes.STRING },
  deuda: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    get() { return Number(this.getDataValue('deuda')); }
  }
}, { tableName: 'usuarios' });

// La clave nunca sale en las respuestas JSON
Usuario.prototype.toJSON = function () {
  const { clave, ...publico } = this.get();
  return publico;
};

export default Usuario;
