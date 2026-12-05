import express from 'express';
import controller from '../controllers/reservas.controller.js';
import { requiereSesion, requiereRol } from '../middlewares/auth.js';

const router = express.Router();

router.use(requiereSesion);

router.get('/lista-espera', requiereRol('encargado'), controller.listaEspera);
router.get('/', controller.listar);                       // estudiante: solo las suyas
router.post('/', requiereRol('estudiante'), controller.crear);   // { equipoId, inicio, fin }
router.patch('/:id/asignar', requiereRol('encargado'), controller.asignar);
router.patch('/:id/cancelar', controller.cancelar);

export default router;
