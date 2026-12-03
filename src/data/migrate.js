import fs from 'node:fs';
import sequelize from '../config/database.js';
import { Usuario, Equipo, Unidad, Solicitud } from '../models/relaciones.js';
import { hashClave } from '../utils/seguridad.js';

const seed = JSON.parse(fs.readFileSync(new URL('./seed.json', import.meta.url), 'utf8'));

async function migrate() {
  try {
    await sequelize.sync({ force: true });

    // las claves del seed están en texto plano: se guardan con hash
    await Usuario.bulkCreate(seed.usuarios.map(({ clave, ...u }) => ({ ...u, clave: hashClave(clave) })));
    await Equipo.bulkCreate(seed.equipos);
    await Unidad.bulkCreate(seed.unidades);
    await Solicitud.bulkCreate(seed.solicitudes);

    console.log(
      `Migración lista: ${seed.usuarios.length} usuarios, ${seed.equipos.length} equipos, ` +
      `${seed.unidades.length} unidades y ${seed.solicitudes.length} solicitudes.`
    );
  } catch (err) {
    console.error('Error en la migración', err);
  } finally {
    await sequelize.close();
  }
}

migrate();
