import express from 'express'
import bodyParser from 'body-parser';
import cors from 'cors'

//import productosRouter from './src/routes/productos.routes.js'
//import usuariosRouter from './src/routes/usuarios.routes.js'
//import ordenesRouter from './src/routes/ordenes.routes.js'

const app = express()
app.use(bodyParser.json());
app.use(cors());

app.get('/',(request, response) => {
  return response.status(200).json({ message: "OK" })
});

//app.use('/productos', productosRouter);
//app.use('/usuarios', usuariosRouter);
//app.use('/ordenes', ordenesRouter)

export default app;