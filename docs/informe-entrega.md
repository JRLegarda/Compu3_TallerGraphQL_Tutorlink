# Informe de entrega — TutorLink GraphQL

Taller de Backend (NodeJS). Traducción a GraphQL de la API REST de TutorLink.

## 1. Enlaces

| Elemento | Enlace / ubicación |
|---|---|
| Repositorio | https://github.com/JRLegarda/Compu3_TallerGraphQL_Tutorlink (rama `dev`) |
| API desplegada | **Pendiente**: completar con la URL de Render (`https://<servicio>.onrender.com/graphql`) |
| Revisión de funcionalidades | `postman/TutorLink-GraphQL.postman_collection.json` y `graphql/demo.graphql` |
| Guía de configuración | `README.md` |

## 2. Cumplimiento del enunciado

| Requisito | Estado | Dónde |
|---|---|---|
| Gestión de usuarios con roles (superadmin / usuario regular) | Hecho. `admin` ≈ superadmin, `student` ≈ usuario regular, `tutor` es del dominio | `src/user/` |
| Solo superadmin crea, modifica o elimina usuarios | Hecho. `createUser`, `updateUser`, `updateUserRoles`, `deactivateUser` requieren `admin` | `src/user/user.resolver.ts` |
| Usuarios autenticados ven la lista de usuarios | Hecho. `users`, `user(id)` | `src/user/user.resolver.ts` |
| Módulo principal CRUD con ownership | Hecho. `Booking`: crear, listar propias, ver, editar, cancelar, eliminar; admin ve todas | `src/booking/` |
| Relación con el módulo 2 | Hecho. `Review.booking` y `Booking.review` | `src/review/` |
| Módulo 2 (reseñas) con CRUD | Hecho. `createReview`, `updateReview`, `deleteReview`, consultas | `src/review/` |
| Autenticación JWT (registro y login) | Hecho. `signup`, `login`, `logout` con `tokenVersion` | `src/user/` |
| Proteger rutas con middleware de autenticación y autorización | Hecho. `@Auth(...roles)` y guards | `src/user/decorators/`, `src/user/guards/` |
| Fragments | Hecho. `UserFields`, `BookingFields`, `ReviewFields`, `ReviewDetailFields` | `graphql/demo.graphql` |
| Manejo de errores | Hecho. Códigos estables (`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_REQUEST`, `CONFLICT`) sin stacktraces | `src/common/graphql/format-error.ts` |
| Validaciones de entrada | Hecho. `class-validator` en todos los inputs | `src/*/dto/` |
| README con configuración, funcionalidad, pendientes y dificultades | Hecho | `README.md` |
| Despliegue en la nube | **Pendiente**. Configuración lista (`Dockerfile`, `render.yaml`, `docs/despliegue.md`); falta crear el servicio en Render | — |
| Archivo para revisar funcionalidades | Hecho | `postman/`, `graphql/` |

## 3. Decisiones de diseño

- **Reservas sin perfil de tutor ni materias.** El REST usa `TutorProfile` y `Subject`. No se portaron: la reserva relaciona dos `User` y guarda la materia como texto. Por eso no se valida que el tutor dicte esa materia.
- **Concurrencia.** Crear, editar y cambiar el estado de una reserva ocurre dentro de una transacción con bloqueo de filas. Sin ese bloqueo, 15 peticiones simultáneas crearon 10 reservas en la misma franja; con bloqueo, solo se crea 1.
- **Reseñas duplicadas.** Un índice único sobre la reserva impide dos reseñas aunque lleguen a la vez.
- **Borrado de usuarios.** Se desactiva (`deactivateUser`) para conservar el historial, en vez de borrarlo.
- **Esquema de base de datos.** No hay migraciones; TypeORM crea las tablas con `DB_SYNCHRONIZE=true`. Es una limitación conocida.

## 4. Pruebas realizadas

| Prueba | Resultado |
|---|---|
| `pnpm run build` | Correcto |
| `pnpm run lint` | Sin errores |
| `pnpm test` (unitarias: formateo de errores) | 4 de 4 |
| `pnpm run test:e2e` (base PostgreSQL 14.3 limpia) | 21 de 21 (reservas, reseñas, usuarios, salud) |
| Colección Postman con Newman | 30 peticiones, 32 verificaciones, 0 fallos |
| Imagen Docker en modo producción | Arranca, ejecuta `runSeed` y responde GraphiQL |

Las pruebas e2e borran los datos de la base a la que apuntan (`runSeed`). No deben ejecutarse contra la base de la nube.

## 5. Pendientes

1. Crear el servicio en Render con `render.yaml` y poner la URL en este informe y en el README.
2. Ejecutar `runSeed` una vez en la nube y probar la colección Postman contra esa URL.
3. Abrir el PR de `feature/cierre-entrega` hacia `dev` y fusionarlo.
4. Pasar `dev` a `main` al cierre del taller.

## 6. Dificultades encontradas

- El REST valida los cruces consultando antes de insertar, lo que permite duplicados con peticiones simultáneas. Se corrigió con bloqueo de filas.
- Para cumplir el criterio de fragments, las operaciones se agruparon en un solo documento y se ejecutan eligiendo la operación. GraphQL rechaza fragments que no se usan.
- `pnpm test` no tenía pruebas unitarias; se añadieron las del formateo de errores.

## 7. Uso de herramientas de IA

El código de esta entrega se desarrolló con apoyo de Claude Code (asistente de programación con IA), bajo la dirección y revisión de Miguel Pérez. La IA propuso y escribió buena parte del código, las pruebas y la documentación; Miguel definió el alcance, revisó los cambios, ejecutó las pruebas e integró las ramas.

Los commits de esta entrega figuran con el autor configurado en Git (Miguel) y no indican la participación de la IA. Se declara aquí por transparencia.

Antes de la sustentación, cada integrante debe poder explicar el funcionamiento de las partes que entrega.
