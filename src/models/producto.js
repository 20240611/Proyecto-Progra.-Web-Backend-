import sequelize from "../config/database.js";
import { DataTypes } from 'sequelize';

const Producto = sequelize.define('producto', {
/*  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  }, 
  imagen: {
    type: DataTypes.STRING,
    allowNull: false
  },
  marca:  {
    type: DataTypes.STRING,
    allowNull: false
  },
  nombre:  {
    type: DataTypes.STRING,
    allowNull: false
  },
  descuento:  {
    type: DataTypes.STRING,
    allowNull: false
  },
  precio:  {
    type: DataTypes.DECIMAL,
    allowNull: false
  },
  precioOriginal:  {
    type: DataTypes.DECIMAL,
    allowNull: false
  }*/
})

export default Producto