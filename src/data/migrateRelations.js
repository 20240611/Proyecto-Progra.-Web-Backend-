import sequelize from '../config/database.js';

async function migrateRelations() {
  try {
    await sequelize.authenticate();

    await sequelize.transaction(async (t) => {
      const relaciones = [
        {
          tabla: 'solicitudes',
          columna: 'equipoId',
          referencia: 'equipos',
          nombre: 'fk_solicitudes_equipo',
          regla: 'RESTRICT'
        },
        {
          tabla: 'reservas',
          columna: 'equipoId',
          referencia: 'equipos',
          nombre: 'fk_reservas_equipo',
          regla: 'RESTRICT'
        },
        {
          tabla: 'reservas',
          columna: 'solicitudId',
          referencia: 'solicitudes',
          nombre: 'fk_reservas_solicitud',
          regla: 'SET NULL'
        }
      ];

      for (const r of relaciones) {
        await sequelize.query(`
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1
              FROM pg_constraint
              WHERE conname = '${r.nombre}'
              AND conrelid = 'public.${r.tabla}'::regclass
            ) THEN
              ALTER TABLE public.${r.tabla}
              ADD CONSTRAINT ${r.nombre}
              FOREIGN KEY ("${r.columna}")
              REFERENCES public.${r.referencia}(id)
              ON UPDATE CASCADE
              ON DELETE ${r.regla};
            END IF;
          END $$;
        `, { transaction: t });

        console.log(`Relación verificada: ${r.nombre}`);
      }
    });

    console.log('Migración de relaciones completada.');
  } catch (err) {
    console.error('Error en la migración de relaciones:', err);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrateRelations();