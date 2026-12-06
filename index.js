import app from './app.js';
import sequelize from './src/config/database.js';
import './src/models/relaciones.js';

async function main() {
  try {
    const init = process.argv.includes('--init');

    if (init && process.env.DATABASE_URL) {
      throw new Error(
        'No se permite reiniciar la base de datos en la nube.'
      );
    }

    await sequelize.sync({ force: init });

    const PORT = Number(process.env.PORT || 3005);

    app.listen(PORT, () => {
      console.log(
        'Aplicación corriendo en el puerto ' + PORT
      );
    });

  } catch (error) {
    console.error(error);
  }
}

if (!process.env.VERCEL) {
  main();
}

export default app;