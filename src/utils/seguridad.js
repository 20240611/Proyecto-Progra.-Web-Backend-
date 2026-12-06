import crypto from 'node:crypto';

const SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : 'cambia-este-secreto-en-produccion');
if (!SECRET) throw new Error('Configura JWT_SECRET antes de iniciar la API en producción.');
const DURACION_MS = 8 * 60 * 60 * 1000; // 8 horas

/* ---- contraseñas (scrypt, sin dependencias externas) ---- */
export function hashClave(clave) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(clave), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verificarClave(clave, guardada) {
  const [salt, hash] = String(guardada || '').split(':');
  if (!salt || !hash) return false;
  const calculado = crypto.scryptSync(String(clave), salt, 64);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calculado.length && crypto.timingSafeEqual(calculado, esperado);
}

/* ---- tokens firmados (HMAC-SHA256) ---- */
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const firmar = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

export function crearToken({ id, rol }) {
  const cuerpo = b64({ id, rol, exp: Date.now() + DURACION_MS });
  return `${cuerpo}.${firmar(cuerpo)}`;
}

export function verificarToken(token) {
  const [cuerpo, firma] = String(token || '').split('.');
  if (!cuerpo || !firma) return null;
  const esperada = firmar(cuerpo);
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8'));
    return payload.exp > Date.now() ? payload : null;
  } catch {
    return null;
  }
}
