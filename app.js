import express from 'express'
import bodyParser from 'body-parser';
import cors from 'cors'

import usuariosRouter from './src/routes/usuarios.routes.js'
import equiposRouter from './src/routes/equipos.routes.js'
import unidadesRouter from './src/routes/unidades.routes.js'
import solicitudesRouter from './src/routes/solicitudes.routes.js'
import reservasRouter from './src/routes/reservas.routes.js'

const app = express()
app.use(bodyParser.json({ limit: '2mb' }));
app.use(cors());
app.use((req, res, next) => { req.body ??= {}; next(); });   // Express 5: body es undefined si no se envía JSON

app.get('/',(request, response) => {
  return response.status(200).json({ message: "OK" })
});

app.use('/usuarios', usuariosRouter);
app.use('/equipos', equiposRouter);
app.use('/unidades', unidadesRouter);
app.use('/solicitudes', solicitudesRouter);
app.use('/reservas', reservasRouter);

app.use((req, res) => res.status(404).json({ message: 'Ruta no encontrada.' }));

// Middleware de errores (siempre al final)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    message: status === 500 ? 'Error interno del servidor.' : err.message,
    ...(err.detalles ? { errores: err.detalles } : {})
  });
});

export default app;
