import express from 'express';
import controller from '../controllers/equipos.controller.js';
import { requiereSesion, requiereRol } from '../middlewares/auth.js';

const router = express.Router();
const encargado = [requiereSesion, requiereRol('encargado')];

// consulta pública (catálogo)
router.get('/', controller.listar);
router.get('/resumen', controller.resumen);   // antes de '/:id'
router.get('/:id', controller.obtener);

// gestión: solo encargado
router.post('/', ...encargado, controller.crear);
router.put('/:id', ...encargado, controller.actualizar);
router.delete('/:id', ...encargado, controller.eliminar);

export default router;
