import express from 'express';
import controller from '../controllers/usuarios.controller.js';
import { requiereSesion, requiereRol } from '../middlewares/auth.js';

const router = express.Router();

// públicas
router.post('/login', controller.login);
router.post('/registro/estudiante', controller.registrarEstudiante);
router.post('/registro/encargado', controller.registrarEncargado);

// con sesión
router.get('/me', requiereSesion, controller.yo);
router.get('/', requiereSesion, requiereRol('encargado'), controller.listar);   // ?rol=&estado=
router.get('/:id', requiereSesion, controller.obtener);
router.patch('/:id', requiereSesion, controller.actualizar);

export default router;
