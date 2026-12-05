# Informe de entrega — TutorLink GraphQL

| | |
|---|---|
| **Curso** | Computación en Internet III — Taller Backend (Node.js) |
| **Docente** | Gustavo Adolfo González Medina |
| **Entrega** | Martes 1 de diciembre de 2026 |
| **Tema** | Traducción de una API REST (TutorLink) a GraphQL con Node.js y TypeScript |
| **Stack** | NestJS 12, Apollo (GraphQL code-first), TypeORM, PostgreSQL 14, Passport JWT, bcrypt, class-validator |

---

## 1. Enlaces

| Elemento | Enlace |
|---|---|
| Repositorio | https://github.com/JRLegarda/Compu3_TallerGraphQL_Tutorlink (rama `main`) |
| API desplegada | https://compu3-tallergraphql-tutorlink.onrender.com/graphql |
| Revisión de funcionalidades | `postman/TutorLink-GraphQL.postman_collection.json` (Postman) y `graphql/demo.graphql` (GraphiQL) |
| Guía de instalación y ejecución | `README.md` |

## 2. Resumen

Se tradujo la API REST de TutorLink (marketplace de tutorías universitarias) a una API GraphQL que conserva sus reglas de negocio: registro con JWT, roles, reservas con propietario y estados, y reseñas sobre reservas completadas.

La API expone 29 operaciones (12 queries y 17 mutations) sobre tres entidades principales (`User`, `Booking`, `Review`), más los tipos auxiliares de respuesta y entrada. Cada operación protegida valida el JWT y el rol requerido. Los errores llegan con un código estable en `extensions.code`, sin detalles internos.

El código compila, pasa lint, las pruebas unitarias (4) y las pruebas e2e (21) sobre una base PostgreSQL limpia. La colección de Postman se ejecutó completa con Newman sin fallos. La API está desplegada en Render y responde en https://compu3-tallergraphql-tutorlink.onrender.com/graphql; se verificaron la introspección, `health`, `login` y `users` contra ese entorno.

## 3. Cumplimiento del enunciado

### 3.1 Requisitos funcionales

| Requisito | Estado | Implementación |
|---|---|---|
| Roles de usuario: superadmin y usuario regular | Cumple | Roles `admin` (superadmin), `student` (regular) y `tutor` (dominio de TutorLink) |
| Superadmin crea, modifica y elimina usuarios | Cumple | `createUser`, `updateUser`, `updateUserRoles`, `deactivateUser` (solo `admin`). La eliminación es lógica para conservar el historial |
| Usuarios autenticados ven otros usuarios | Cumple | `users`, `user(id)` |
| Módulo 1: CRUD con ownership | Cumple | `Booking`: `createBooking`, `myBookings`, `booking`, `updateBooking`, `deleteBooking`, `confirmBooking`, `completeBooking`, `cancelBooking`, `allBookings` |
| Usuarios autenticados solo gestionan lo propio; el admin gestiona todo | Cumple | Ver matriz de permisos (sección 4) |
| Módulo 2 relacionado con el módulo 1 | Cumple | `Review` 1:1 con `Booking`; `Review.booking` y `Booking.review` |
| Registro y autenticación con JWT | Cumple | `signup`, `login`, `logout`, `me`. Token firmado con `JWT_SECRET`; invalidación con `tokenVersion` |
| Rutas protegidas con autenticación y autorización | Cumple | Decorador `@Auth(...roles)`, `GraphQlAuthGuard` y `UserRoleGuard` |
| Operaciones de usuarios, comentarios (reseñas) y reacciones | Parcial | Usuarios y reseñas cumplen. Las reacciones no hacen parte del dominio de TutorLink |

### 3.2 Criterios de evaluación

| Criterio | Peso | Evidencia |
|---|---|---|
| Consultas y mutaciones CRUD | 30 % | 9 mutations y 8 queries de reservas y reseñas, más las de usuarios. Ver `docs/bookings.md` y `docs/reviews.md` |
| Fragments | 10 % | Cuatro fragments reutilizables en `graphql/demo.graphql`, usados en 21 lugares |
| Manejo de errores | 10 % | Códigos `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_REQUEST`, `CONFLICT`; ver sección 7 |
| Calidad del código y TypeScript | 15 % | Modo `strict`; módulos por dominio; DTOs tipados; comentarios en las reglas no obvias |
| Funcionalidad y validaciones | 15 % | `class-validator` con `whitelist` y `forbidNonWhitelisted`; reglas de fechas, solapes y transiciones de estado |
| Seguridad en autenticación y autorización | 10 % | JWT con invalidación; autorización por rol y por propiedad; errores sin stacktrace |
| Documentación y presentación | 10 % | Este informe, README y guías en `docs/` |

## 4. Modelo de datos

| Entidad | Campos principales | Relaciones |
|---|---|---|
| `User` | `id`, `email` (único), `password` (no se expone), `fullName`, `isActive`, `roles[]`, `tokenVersion` | — |
| `Booking` | `id`, `subjectName`, `startAt`, `endAt`, `status`, `createdAt` | `student` → `User`; `tutor` → `User`; `review` (inversa) |
| `Review` | `id`, `rating` (1 a 5), `comment`, `createdAt`, `updatedAt` | `booking` → `Booking` (1:1, única); `student` → `User` |

Estados de la reserva: `PENDING` → `CONFIRMED` → `COMPLETED`; `CANCELLED` como salida desde `PENDING` o `CONFIRMED`.

## 5. Matriz de permisos

| Operación | Quién puede ejecutarla |
|---|---|
| `signup`, `login`, `health` | Público |
| `me`, `logout`, `users`, `user`, `myBookings`, `booking`, `review`, `myReviews`, `tutorReviews` | Cualquier usuario autenticado (`booking` y `reviewByBooking` solo para participantes o admin) |
| `createUser`, `updateUser`, `updateUserRoles`, `deactivateUser` | `admin` |
| `allBookings`, `allReviews` | `admin` |
| `createBooking` | `student` |
| `updateBooking` | Estudiante dueño (solo reservas `PENDING`) o `admin` |
| `confirmBooking`, `completeBooking` | Tutor de la reserva o `admin` |
| `cancelBooking` | Estudiante o tutor de la reserva, o `admin` |
| `deleteBooking` | Estudiante dueño (solo `PENDING` o `CANCELLED`) o `admin` |
| `createReview` | `student` dueño de una reserva `COMPLETED` |
| `updateReview`, `deleteReview` | Autor de la reseña o `admin` |
| `runSeed` | Quien conozca `SEED_KEY` |

## 6. Operaciones y fragments

Listado completo con argumentos en el [README](../README.md). Las reglas de cada módulo están en [`docs/bookings.md`](bookings.md) y [`docs/reviews.md`](reviews.md).

Los fragments están definidos en `graphql/demo.graphql`:

| Fragment | Sobre | Uso |
|---|---|---|
| `UserFields` | `User` | Dentro de `BookingFields` y de `ReviewDetailFields`, y en listados de usuarios |
| `BookingFields` | `Booking` | Operaciones de reservas y `ReviewDetailFields` |
| `ReviewFields` | `Review` | Consultas de reseñas, `Booking.review` y `updateReview` |
| `ReviewDetailFields` | `Review` | Combina `ReviewFields`, `UserFields` y `BookingFields` |

Como GraphQL rechaza los fragments que no se usan, el archivo se ejecuta completo y se elige la operación.

## 7. Manejo de errores

Todos los errores van en `errors[]` con `extensions.code`:

| Código | Cuándo se produce |
|---|---|
| `UNAUTHENTICATED` | Falta el token, es inválido o el usuario fue desactivado |
| `FORBIDDEN` | El rol no basta o el recurso es de otro usuario |
| `NOT_FOUND` | El recurso no existe |
| `BAD_REQUEST` | Validación de entrada o regla de negocio (fechas, estado no permitido, reseña sobre reserva no completada) |
| `CONFLICT` | Cruce de horario de un tutor o reseña duplicada |
| `INTERNAL_SERVER_ERROR` | Error no controlado. El mensaje real solo queda en los logs del servidor |

Las validaciones de entrada incluyen `extensions.details` con cada campo inválido. Las respuestas nunca incluyen stacktraces ni rutas del servidor.

## 8. Pruebas

| Prueba | Comando | Resultado |
|---|---|---|
| Compilación | `pnpm run build` | Correcta |
| Lint | `pnpm run lint` | Sin errores |
| Unitarias (formateo de errores) | `pnpm test` | 4 de 4 |
| E2E: reservas, reseñas, usuarios y salud | `pnpm run test:e2e` | 21 de 21, sobre PostgreSQL 14.3 vacía |
| Colección Postman | Newman 6 sobre `postman/TutorLink-GraphQL.postman_collection.json` | 30 peticiones, 32 verificaciones, 0 fallos |
| Concurrencia de reservas | 15 peticiones simultáneas a la misma franja | Sin bloqueo: 10 reservas creadas. Con bloqueo: 1 |
| Imagen Docker en modo producción | `docker build` y arranque | Arranca, ejecuta `runSeed` y sirve GraphiQL; el proceso corre como usuario no root |

Las pruebas e2e borran los datos de la base a la que apuntan. Deben ejecutarse solo contra una base de pruebas.

## 9. Decisiones de diseño

- **Reservas entre usuarios, sin perfil de tutor.** El REST usa `TutorProfile` y `Subject`. Aquí el tutor es un `User` con rol `tutor` y la materia es texto. Consecuencia: no se valida que el tutor dicte la materia.
- **Concurrencia con bloqueo de filas.** Crear, editar y cambiar el estado de una reserva ocurre en una transacción con bloqueo pesimista sobre la fila del tutor o de la reserva. Así no se pueden crear dos reservas que se crucen aunque lleguen a la vez.
- **Reseñas únicas por índice.** La relación 1:1 con `Booking` tiene índice único; si dos peticiones simultáneas intentan reseñar la misma reserva, la segunda recibe `CONFLICT`.
- **Visibilidad de la reserva desde la reseña.** `Review.booking` devuelve `null` a quien no participa en la reserva y no es admin. Así una reseña pública no revela la reserva ajena.
- **Desactivar en lugar de borrar usuarios.** Conserva reservas y reseñas. La reactivación es `updateUser` con `isActive: true`.
- **Esquema generado en memoria en producción.** Con `NODE_ENV=production` no se escribe `src/schema.gql`, porque la imagen no incluye `src/`.

## 10. Despliegue en la nube

| Elemento | Estado |
|---|---|
| `Dockerfile` (build con pnpm, imagen de ejecución con dependencias de producción) | Listo y probado en local |
| `render.yaml` (servicio web y base PostgreSQL) | Ejecutado en Render |
| `docs/despliegue.md` (pasos) | Listo |
| URL pública | https://compu3-tallergraphql-tutorlink.onrender.com/graphql |

El servicio está desplegado y el seed cargó las cuentas demo (`admin`, `ana`, `luis`, `tutor1`, `tutor2`). Se verificaron la introspección del esquema, `health`, `login` y `users` contra la URL pública. En el plan gratuito la primera petición tras un periodo sin tráfico puede tardar mientras el servicio despierta.

## 11. Limitaciones y trabajo pendiente

1. **Sin migraciones.** El esquema se crea con `DB_SYNCHRONIZE=true`. Para producción real debería usarse TypeORM Migrations.
2. **Sin perfil de tutor ni materias.** Ver sección 9.
3. **Reacciones.** Mencionadas en el enunciado; no pertenecen al dominio de TutorLink y no se implementaron.
4. **Consultas N+1.** `Booking.review` consulta una reseña por cada reserva listada. Con paginación de 10 es aceptable; la mejora sería usar DataLoader.
5. **Credenciales demo públicas.** Las contraseñas del seed (`Secreta123`) son conocidas. El entorno desplegado es solo para demostración.
6. **`runSeed` es destructivo.** Protegido por clave, pero borra todos los datos.

## 12. Dificultades encontradas

- El REST valida los cruces consultando antes de insertar. Con peticiones simultáneas permite duplicados; se corrigió con bloqueo de filas y se verificó con una prueba de carrera.
- Pruebas e2e con la misma base: al ejecutarse en paralelo se pisaban los datos. Se fijó la ejecución secuencial (`fileParallelism: false`).
- Los errores de NestJS exponían stacktraces y rutas locales. Se centralizó el formateo en `format-error.ts`.
- Las imágenes Docker no incluyen `src/`, y la configuración de GraphQL intentaba escribir `schema.gql` al arrancar. Se condicionó a `NODE_ENV`.
- Operaciones de reseñas: el fragment `ReviewDetailFields` incluye `booking`, que puede ser `null`. Se documentó en `docs/reviews.md`.

## 13. Repartición del trabajo

| Integrante | Responsabilidad | Ramas y PRs |
|---|---|---|
| A | Base GraphQL, usuarios, JWT, roles, seed y documentación inicial | `feature/graphql-typeorm-setup`, `feature/user-auth-infrastructure`, `feature/user-auth-operations`, `feature/seed-and-user-docs` |
| B | Módulo `Booking`, administración de usuarios, formato de errores, pruebas de reservas, despliegue (Docker, Render), informe | `feature/bookings`, `feature/deploy`, `feature/cierre-entrega` |
| C | Módulo `Review`, relación con `Booking`, fragments, colección Postman, documentación de reseñas | `feature/review-model`, `feature/review-rules`, `feature/review-api`, `feature/review-seed`, `feature/review-evidence`, `feature/review-tests` |

Las ramas de trabajo se fusionaron en `dev` por Pull Request y, al cierre de la entrega, el resultado se consolidó en **`main`** (rama principal del repositorio).

## 14. Guía de revisión

1. Clonar el repositorio y usar la rama **`main`**.
2. Seguir la sección *Cómo correr en local* del README.
3. Ejecutar `runSeed` y después las operaciones de `graphql/demo.graphql` o la colección Postman.
4. Revisar la matriz de la sección 5 con los tokens de `ana`, `luis`, `tutor1` y `admin`.
5. Ejecutar `pnpm run test:e2e` contra una base vacía para verificar las reglas.

## 15. Uso de herramientas de IA

En la elaboración del taller se usaron agentes y modelos de IA como apoyo al desarrollo y a la documentación, entre ellos:

- **Cursor** (agente de código en el IDE), incluyendo asistentes como el agente Composer / Auto de Cursor.
- **Claude** (familia de modelos de Anthropic), para razonamiento, revisión de diseño y apoyo en implementación.
- **DeepSeek**, como modelo adicional para asistencia en código y redacción técnica.

La IA se empleó para acelerar la traducción REST → GraphQL, proponer estructura de módulos/resolvers, ayudar con pruebas, documentación y despliegue. El equipo revisó, adaptó e integró el resultado (reglas de negocio de TutorLink, decisiones de diseño, commits y PRs) y es responsable del contenido entregado.
