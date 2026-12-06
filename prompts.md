# Registro de prompts de IA
## Proyecto: Almacén de Equipos

Este archivo documenta las instrucciones utilizadas
para apoyar el desarrollo del backend con Node.js,
Express, Sequelize y PostgreSQL.

## 1. Organización del backend

### Prompt
Organiza el backend del proyecto separando las rutas,
controladores, servicios, modelos y repositorios.

Mantén las funcionalidades de cada historia de usuario
y evita duplicar la lógica de negocio.

### Resultado
Se organizó el backend en carpetas según las
responsabilidades de cada archivo.

## 2. Conexión con la base de datos

### Prompt
Configura la conexión con PostgreSQL utilizando Sequelize.

Utiliza variables de entorno para las credenciales
y permite la conexión desde un entorno local
y desde un servicio en la nube.

### Resultado
Se centralizó la configuración de la base de datos
en src/config/database.js.

## 3. Modelos y relaciones

### Prompt
Define los modelos de Usuario, Equipo, Unidad,
Solicitud y Reserva utilizando Sequelize.

Establece las relaciones necesarias entre las entidades
para integrar las historias de usuario y mantener
la consistencia de los datos.

### Resultado
Se definieron los modelos y sus asociaciones
para almacenar los datos en PostgreSQL.

## 4. Implementación de la API REST

### Prompt
Implementa los endpoints necesarios para gestionar
usuarios, equipos, unidades, solicitudes y reservas.

Utiliza los métodos HTTP correspondientes,
valida los datos recibidos y devuelve códigos
de respuesta adecuados.

### Resultado
Se implementaron rutas, controladores y servicios
para gestionar las operaciones del sistema.

## 5. Autenticación y seguridad

### Prompt
Implementa la autenticación de usuarios y protege
las rutas según los roles de estudiante y encargado.

Evita almacenar contraseñas en texto plano
y valida los permisos antes de ejecutar
las operaciones restringidas.

### Resultado
Se incorporaron mecanismos de autenticación,
protección de contraseñas y control de acceso.

## 6. Integración de las historias de usuario

### Prompt
Integra las funcionalidades de inventario, solicitudes,
aprobación, entrega, devoluciones y reservas.

Utiliza los datos almacenados en PostgreSQL
y actualiza los estados correspondientes
sin generar registros duplicados.

### Resultado
Se integraron las operaciones de las historias
de usuario mediante los servicios del backend
y una base de datos compartida.

## 7. Reservas anticipadas y lista de espera

### Prompt
Implementa la lógica de reservas anticipadas
considerando la disponibilidad de equipos
según las fechas seleccionadas.

Gestiona las reservas confirmadas, canceladas
y en espera. Permite convertir una reserva
confirmada en una solicitud de préstamo
sin generar duplicados.

### Resultado
Se implementó la gestión de reservas y listas
de espera, integrándola con el inventario
y las solicitudes de préstamo.

## 8. Corrección de errores de integración

### Prompt
Revisa la comunicación entre el frontend
y los endpoints del backend.

Identifica errores en las rutas, métodos HTTP,
formatos JSON y respuestas del servidor.

Conserva las funcionalidades existentes
al realizar las correcciones.

### Resultado
Se realizaron ajustes en los servicios y rutas
para facilitar la comunicación entre el frontend
y el backend.

## Herramientas de IA utilizadas

- ChatGPT.
- Modelo utilizado: [Completar].

## Conclusiones sobre el uso de IA

### Aspectos positivos

- Facilitó la implementación de la API REST.
- Ayudó a comprender Sequelize y PostgreSQL.
- Agilizó la identificación y corrección de errores.
- Facilitó la integración de las historias de usuario.
- Ayudó a organizar y documentar el código.

### Aspectos negativos

- Algunas respuestas requirieron modificaciones
  para adaptarse a la estructura del proyecto.
- En ocasiones se propusieron soluciones que
  no consideraban todas las reglas de negocio.
- El código generado requiere revisión manual
  y pruebas antes de incorporarse al proyecto.

### Conclusión general

La inteligencia artificial fue utilizada como
herramienta de apoyo durante el desarrollo.
Los integrantes son responsables de revisar,
comprender, adaptar y verificar el código
incorporado al proyecto.