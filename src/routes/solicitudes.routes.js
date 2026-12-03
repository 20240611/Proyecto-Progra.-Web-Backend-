import express from 'express';
import controller from '../controllers/solicitudes.controller.js';
import { requiereSesion, requiereRol } from '../middlewares/auth.js';

const router = express.Router();
const encargado = requiereRol('encargado');

router.use(requiereSesion);

// rutas fijas antes de '/:id'
router.get('/contadores', encargado, controller.contadores);
router.get('/unidades-libres', controller.unidadesLibres);   // ?equipoId=&fechaInicio=&fechaFin=
router.get('/prestamo/:codigo', encargado, controller.porCodigoPrestamo);

router.get('/', controller.listar);                          // estudiante: solo las suyas
router.get('/:id', controller.obtener);
router.post('/', controller.crear);
router.patch('/:id/cancelar', controller.cancelar);

router.patch('/:id/aprobar', encargado, controller.aprobar);       // { unidadCodigo, motivo }
router.patch('/:id/rechazar', encargado, controller.rechazar);     // { motivo }
router.patch('/:id/entregar', encargado, controller.entregar);     // { accesoriosEntregados, observaciones, fechaEntrega }
router.patch('/:id/devolver', encargado, controller.devolver);     // { fechaDevolucion, estadoRetorno, accesoriosDevueltos, observaciones }
router.patch('/:id/renovar', encargado, controller.renovar);       // { nuevaFechaFin }

export default router;
