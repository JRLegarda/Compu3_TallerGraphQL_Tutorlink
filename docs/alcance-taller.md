# Alcance del taller GraphQL (TutorLink)

Documento de referencia que relaciona cada requisito del enunciado (`docs/2026B-CI3-TallerGraphQL.pdf`) con la implementación del repositorio y con el dominio de la API REST original de TutorLink.

## 1. Requisitos del enunciado

| Requisito | Cómo se cubre | Ubicación |
|---|---|---|
| Traducir una API REST existente a GraphQL | Se portan las reglas de negocio de TutorLink REST a una API code-first (NestJS + Apollo) | `src/` |
| Gestión de usuarios con roles | Roles `admin` (superadmin), `student` (usuario regular) y `tutor` (dominio TutorLink) | `src/user/` |
| Solo el superadmin crea, modifica o elimina usuarios | `createUser`, `updateUser`, `updateUserRoles` y `deactivateUser` exigen rol `admin` | `src/user/user.resolver.ts` |
| Los usuarios autenticados ven la lista de usuarios | `users` y `user(id)` exigen JWT | `src/user/user.resolver.ts` |
| Módulo 1: entidad principal con CRUD y ownership | `Booking`: crear, listar propias, ver, editar, cancelar, eliminar; admin ve todas | `src/booking/` |
| Módulo 2 relacionado con el módulo 1 | `Review` 1:1 con `Booking`; relación en ambos sentidos (`Review.booking`, `Booking.review`) | `src/review/` |
| Registro y autenticación con JWT | `signup`, `login`, `logout`, `me`; invalidación de tokens con `tokenVersion` | `src/user/` |
| Proteger rutas con autenticación y autorización | Decorador `@Auth(...roles)`, `GraphQlAuthGuard` y `UserRoleGuard` | `src/user/decorators/`, `src/user/guards/` |
| Consultas, mutaciones y fragments | Operaciones CRUD de ambos módulos; fragments reutilizables | `src/*/*.resolver.ts`, `graphql/demo.graphql` |
| Manejo de errores | Códigos estables en `extensions.code`, sin stacktraces | `src/common/graphql/format-error.ts` |
| Validación de entrada | `class-validator` en todos los inputs, con `whitelist` y `forbidNonWhitelisted` | `src/*/dto/` |
| Documentación y archivo para revisar | README, guías en `docs/` y colección Postman | `README.md`, `docs/`, `postman/` |
| Despliegue en la nube | Desplegado en Render: https://compu3-tallergraphql-tutorlink.onrender.com/graphql | `Dockerfile`, `render.yaml`, `docs/despliegue.md` |

## 2. Reglas de negocio de TutorLink que se conservan

1. Registro e inicio de sesión con JWT. Los registros nuevos reciben el rol `student`.
2. Solo `admin` gestiona roles, creación de usuarios y desactivación.
3. Las reservas tienen propietario (estudiante) y tutor, y siguen el flujo `PENDING` → `CONFIRMED` → `COMPLETED`, con `CANCELLED` como salida.
4. Un tutor no tiene dos reservas activas que se crucen en el tiempo.
5. Una reseña solo la escribe el estudiante de una reserva `COMPLETED`, y solo una por reserva.

## 3. Adaptaciones frente al REST

| REST | GraphQL | Motivo |
|---|---|---|
| `TutorProfile` (perfil de tutor) | No se portó. El tutor es un `User` con rol `tutor` | Fuera del alcance del taller; reduce el tamaño del modelo |
| `Subject` (materia) | Texto libre `subjectName` en la reserva | Igual que el anterior |
| Validación de cruces consultando antes de insertar | Transacción con bloqueo de filas | Evita reservas duplicadas por concurrencia |
| Borrado de usuarios | Desactivación (`deactivateUser`) | Conserva el historial de reservas y reseñas |

## 4. Fuera de alcance

- Reacciones: el enunciado las menciona, pero no pertenecen al dominio de TutorLink.
- Perfil de tutor, materias y promedio de tutores por materia.
- Migraciones de base de datos.
