import express from 'express';
import controller from '../controllers/unidades.controller.js';
import { requiereSesion, requiereRol } from '../middlewares/auth.js';

const router = express.Router();
const encargado = [requiereSesion, requiereRol('encargado')];

router.get('/', controller.listar);                                             // ?equipoId=&estado=
router.post('/', ...encargado, controller.crear);
router.patch('/:codigo/estado', ...encargado, controller.cambiarEstado);
router.delete('/:codigo', ...encargado, controller.eliminar);

export default router;
