# Almacén de Equipos — Backend

## Tema 7 — Préstamos de equipos

**Curso:** Programación Web  
**Sección:** 652  
**Docente:** Juan Carlos Eduardo Romaina Acevedo

## Descripción

API REST para la gestión de préstamos de equipos de laboratorio.
Permite administrar usuarios, equipos, unidades, solicitudes,
préstamos, devoluciones, reservas y listas de espera.

El backend se comunica con el frontend mediante peticiones HTTP
y utiliza PostgreSQL para la persistencia de datos.

## Tecnologías utilizadas

- Node.js
- Express
- JavaScript
- PostgreSQL
- Sequelize
- CORS
- Body Parser
- Crypto

## Instalación y ejecución

1. Clonar el repositorio del backend desde GitHub.

2. Ingresar a la carpeta del proyecto.

3. Instalar las dependencias:

   ```bash
   npm install
   ```

4. Crear una base de datos en PostgreSQL:

   ```sql
   CREATE DATABASE almacendb;
   ```

5. Configurar las variables de entorno correspondientes
   a la conexión de la base de datos.

6. Cargar los datos iniciales, únicamente si se requiere
   inicializar una base de datos de desarrollo:

   ```bash
   npm run migrate
   ```

   Este comando elimina y vuelve a crear las tablas,
   por lo que no debe ejecutarse sobre una base de datos
   de producción con información existente.

7. Ejecutar la aplicación:

   ```bash
   npm run dev
   ```

8. Acceder al servidor:

   ```text
   http://localhost:3005
   ```

## Configuración de la base de datos

La conexión se configura en `src/config/database.js`
mediante Sequelize y PostgreSQL.

| Variable | Descripción |
|---|---|
| DB_HOST | Servidor de base de datos |
| DB_USER | Usuario de PostgreSQL |
| DB_PASSWORD | Contraseña de PostgreSQL |
| DB_NAME | Nombre de la base de datos |
| DB_PORT | Puerto de PostgreSQL |
| DB_SSL | Habilitación de conexión SSL |
| DATABASE_URL | Cadena de conexión alternativa |
| JWT_SECRET | Secreto para la firma de tokens |
| PORT | Puerto del servidor |

Las credenciales y cadenas de conexión deben mantenerse
fuera del repositorio por motivos de seguridad.

## Funcionalidades

- Registro y autenticación de usuarios.
- Control de acceso según el rol del usuario.
- Gestión de equipos y unidades del inventario.
- Registro y consulta de solicitudes de préstamo.
- Aprobación y rechazo de solicitudes.
- Registro de entrega de equipos.
- Gestión de préstamos vigentes y vencidos.
- Registro de devoluciones.
- Gestión de deudas y bloqueos de usuarios.
- Consulta de disponibilidad de equipos.
- Reservas anticipadas y listas de espera.
- Conversión de reservas en solicitudes de préstamo.

## Recursos de la API REST

| Ruta base | Descripción |
|---|---|
| /usuarios | Gestión y autenticación de usuarios |
| /equipos | Gestión de equipos |
| /unidades | Gestión de unidades del inventario |
| /solicitudes | Gestión de solicitudes y préstamos |
| /reservas | Gestión de reservas y disponibilidad |

La API utiliza los métodos HTTP GET, POST, PUT, PATCH
y DELETE según las operaciones de cada recurso.

## Base de datos

La persistencia de datos se realiza mediante PostgreSQL
y modelos de Sequelize.

Los modelos principales son:

- Usuario
- Equipo
- Unidad
- Solicitud
- Reserva

Las asociaciones entre los modelos se encuentran
definidas en `src/models/relaciones.js`.

## Estructura del proyecto

```text
src/
├── config/
│   └── database.js
├── controllers/
├── data/
│   ├── migrate.js
│   └── seed.json
├── middlewares/
├── models/
├── repositories/
│   └── RepositoryBase.js
├── routes/
├── services/
├── tests/
└── utils/
app.js
index.js
package.json
.gitignore
README.md
```

## Arquitectura

- Config: configuración de la conexión a la base de datos.
- Controllers: recepción y respuesta de peticiones HTTP.
- Routes: definición de las rutas de la API.
- Models: definición de entidades y asociaciones.
- Repositories: clase base para operaciones de persistencia.
- Services: implementación de la lógica de negocio.
- Middlewares: autenticación y control de acceso.
- Data: inicialización y carga de datos.
- Tests: archivos HTTP para pruebas de los endpoints.
- Utils: funciones auxiliares, seguridad y manejo de errores.

## Seguridad

- Almacenamiento de contraseñas mediante hash con scrypt.
- Autenticación mediante tokens firmados con HMAC-SHA256.
- Validación de permisos según el rol del usuario.
- Manejo centralizado de errores HTTP.
- Configuración de credenciales mediante variables de entorno.

## Repositorio del frontend

https://github.com/ms-davila/gestion-solicitudes

## Integrantes

| Apellidos y nombres | Código |
|---|---|
| Valeria Noemi Carpio Palacios | 20244899 |
| Mia Sunmy Davila Felix | 20246279 |
| Alonso Gabriel Canales Cardenas | 20240611 |
| Arteaga Hanco Mayte Fernanda | 20240267 |
| Gomez Carner Jimena Alexandra | 20241534 |
| Yamile Natalia Rebatta Campos | 20245828 |