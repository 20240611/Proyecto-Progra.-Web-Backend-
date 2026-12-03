import sequelize from "../config/database.js";
import Producto from "../models/producto.js";
import Usuario from "../models/usuario.js";
import Orden from "../models/orden.js";
import OrdenDetalle from "../models/ordenDetalle.js";
import "../models/relaciones.js";

const productos = [
]

  async function migrate() {
    try {
      await sequelize.sync({ force: true});
      await Producto.bulkCreate(productos);
      await Usuario.bulkCreate(usuarios);
      
      for (const orden of ordenes) {
        await Orden.create(orden, { include: [{ model: OrdenDetalle, as: 'detalles'}]})
      } 
      
    } catch (err) {
      console.error('Error en la migración', err);
    } finally {
      await sequelize.close();
    }
  }

  migrate();