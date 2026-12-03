import sequelize from "../config/database.js"
import RepositoryBase from '../repositories/RepositoryBase.js'
import { Usuario, Producto, Orden, OrdenDetalle } from '../models/relaciones.js'

const repository = new RepositoryBase(Orden);
/*
const includeCompleto = [
    {
        model: Usuario,
        attributes: ['id', 'nombre', 'usuario']
    }, 
    {
        model: OrdenDetalle,
        as: 'detalles',
        include: [{ model: Producto, attributes: ['id', 'nombre', 'marca', 'imagen']}]
    }
]

repository.findAll = async () => {
    return await Orden.findAll({
        include: includeCompleto,
        orden: [['fecha', 'DESC']]
    });
}

repository.findOne = async (id) => {
    return await Orden.findByPk(id, { include: includeCompleto})
}

repository.findByUsuario = async(usuarioId) => {
    return await Orden.findAll({
        where: { usuarioId },
        include: includeCompleto,
        order: [['fecha', 'DESC']]
    })
}
*/
repository.create = async ({ usuarioId, items}) => {
    return await sequelize.transaction(async (t) => {
        let total = 0;
        const detalles = [];

        for (const item of items) {
            const producto = await Producto.findByPk(item.productoId, {transaction: t});

            if (!producto)
                throw new Error(`Producto ${item.productoId} no existe`);

            const precioUnitario = Number(producto.precio);
            const subtotal = precioUnitario * item.cantidad;
            total += subtotal;

            detalles.push({
                productoId: producto.id,
                cantidad: item.cantidad,
                precioUnitario,
                subtotal
            });

        }

        const orden = await Orden.create({
            usuarioId, total, detalles
        }, { include: [{ model: OrdenDetalle, as: 'detalles'}], transaction: t});

        return orden;
    })
}

export default repository;