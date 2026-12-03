import { verificarToken } from '../utils/seguridad.js';
import { HttpError } from '../utils/httpError.js';

// Authorization: Bearer <token>  ->  req.sesion = { id, rol }
export function requiereSesion(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  const payload = tipo === 'Bearer' ? verificarToken(token) : null;
  if (!payload) return next(new HttpError(401, 'Sesión no válida o expirada. Inicia sesión nuevamente.'));
  req.sesion = { id: payload.id, rol: payload.rol };
  next();
}

export const requiereRol = (...roles) => (req, res, next) =>
  roles.includes(req.sesion?.rol) ? next() : next(new HttpError(403, 'No tienes permisos para esta operación.'));
