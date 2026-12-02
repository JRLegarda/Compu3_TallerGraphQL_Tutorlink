# TutorLink GraphQL

API GraphQL de **TutorLink**, marketplace de tutorías universitarias. Este repositorio traduce a GraphQL la API REST del taller NestJS, manteniendo las reglas de negocio y usando el estilo Nest + Apollo visto en clase (`2026-2-graphql-basics`).

| | |
|---|---|
| **Curso** | Computación en Internet III |
| **Taller** | Backend GraphQL (Node.js + TypeScript) |
| **Branch base de desarrollo** | `dev` (`main` solo al cierre de la entrega) |
| **Playground** | [http://localhost:9000/graphql](http://localhost:9000/graphql) |

**Docs del track A**

- [`docs/alcance-taller.md`](docs/alcance-taller.md) — enunciado ↔ dominio TutorLink
- [`docs/auth-y-roles.md`](docs/auth-y-roles.md) — JWT, roles, seed y flujo de demo
- [`docs/despliegue.md`](docs/despliegue.md) — Docker y Render
- [`docs/reviews.md`](docs/reviews.md) — módulo relacionado, fragments, evidencias y casos de error
- [`docs/bookings.md`](docs/bookings.md) — módulo principal: estados, reglas y tipos de entrada

---

## Objetivo del taller

Partir de una API REST existente y exponer la misma funcionalidad vía GraphQL:

- Gestión de usuarios con roles (`admin` ≈ superadmin, `student` ≈ usuario regular; `tutor` por dominio TutorLink).
- Autenticación/autorización con JWT.
- Módulo principal con CRUD y ownership (bookings — integrante B).
- Módulo relacionado (reviews — integrante C).
- Consultas, mutaciones, fragments, validaciones y manejo de errores.
- README, evidencias de prueba y despliegue en nube.

---

## Stack

| Tecnología | Uso |
|---|---|
| NestJS 12 | Framework modular |
| GraphQL + Apollo | API code-first (`autoSchemaFile` → `src/schema.gql`) |
| TypeORM + PostgreSQL | Persistencia |
| Passport JWT + bcrypt | Auth |
| class-validator / class-transformer | Validación de inputs |
| pnpm | Gestor de paquetes |

Patrón de clase: resolvers, `@InputType` / `@ObjectType`, `GraphQlAuthGuard`, `@Auth(...roles)`.

---

## Estado actual del proyecto

### Hecho (track A — base users/auth)

- [x] Scaffold Nest + dependencias GraphQL / TypeORM / JWT / Passport / bcrypt.
- [x] `ConfigModule`, `GraphQLModule` (Apollo), `TypeOrmModule`, bootstrap puerto `9000`.
- [x] Entidad `User`, roles, JWT (`tokenVersion`), guards y decorators GraphQL.
- [x] Ops: `signup`, `login`, `logout`, `me`, `users`, `user`, `updateUserRoles`, `deactivateUser`.
- [x] Seed GraphQL `runSeed` (admin + estudiantes + tutores demo).
- [x] Documentación de alcance, auth/roles y este README.

### Hecho (track B — bookings)

- [x] Módulo `Booking`: CRUD, flujo de estados, ownership y control de cruces de horario.
- [x] `createUser` / `updateUser` para el admin.
- [x] Errores GraphQL uniformes y sin stacktraces.
- [x] Pruebas e2e (`test/booking.e2e-spec.ts`).

### Hecho (track C — reviews y evidencias)

- [x] Módulo `Review` relacionado 1:1 con `Booking`, con CRUD y field resolvers en ambos sentidos.
- [x] Fragments en `graphql/demo.graphql` y colección Postman con casos de éxito y error.
- [x] Pruebas e2e (`test/review.e2e-spec.ts`).

### Pendiente (equipo)

- [ ] Deploy en nube + README/sustentación final (track A al cierre).

### Dominio TutorLink (REST → GraphQL)

| REST (Nest) | GraphQL (este repo) | Responsable |
|---|---|---|
| Users + JWT + roles | `User` + `Seed` | Integrante A |
| Bookings | Módulo principal | Integrante B |
| Reviews | Módulo relacionado | Integrante C |

---

## Requisitos

- Node.js **22 LTS** recomendado
- pnpm
- PostgreSQL 14+ con una base vacía

Si pnpm bloquea scripts nativos (`ERR_PNPM_IGNORED_BUILDS` en `bcrypt`):

```bash
pnpm approve-builds
pnpm rebuild bcrypt
```

---

## Cómo correr en local

1. Instalar dependencias:

```bash
pnpm install
```

2. Copiar entorno:

```bash
cp .env.example .env
```

Ajusta `DB_*`, `JWT_SECRET`, `SEED_KEY` y `ADMIN_*`.

3. PostgreSQL arriba y base `DB_NAME` creada.

4. Arrancar:

```bash
pnpm run start:dev
```

5. Playground: [http://localhost:9000/graphql](http://localhost:9000/graphql)

6. Cargar datos demo:

```graphql
mutation {
  runSeed(key: "mi-clave-seed") {
    message
    admin
    students
    tutors
  }
}
```

7. Login admin (valores de `.env`):

```graphql
mutation {
  login(loginInput: {
    email: "admin@tutorlink.com"
    password: "Secreta123"
  }) {
    token
    roles
  }
}
```

8. En HTTP Headers del playground:

```http
Authorization: Bearer <token>
```

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto HTTP (default `9000`) |
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USERNAME` / `DB_PASSWORD` | PostgreSQL |
| `DB_SYNCHRONIZE` | `true` solo en desarrollo |
| `JWT_SECRET` | Secreto para firmar JWT |
| `JWT_EXPIRES_IN` | Expiración (default `1h`) |
| `SEED_KEY` | Clave de la mutation `runSeed` |
| `DB_SSL` | `true` si PostgreSQL exige TLS |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_FULL_NAME` | Admin creado por el seed |

---

## Operaciones GraphQL (users + auth + seed)

Schema: [`src/schema.gql`](src/schema.gql) (generado; no editar a mano).

| Operación | Tipo | Auth |
|---|---|---|
| `health` | Query | Pública |
| `runSeed(key)` | Mutation | Clave `SEED_KEY` (destructiva) |
| `signup` | Mutation | Pública |
| `login` | Mutation | Pública |
| `me` | Query | JWT |
| `logout` | Mutation | JWT |
| `users` | Query | JWT |
| `user(id)` | Query | JWT |
| `createUser(createUserInput)` | Mutation | JWT + `admin` |
| `updateUser(id, updateUserInput)` | Mutation | JWT + `admin` |
| `updateUserRoles` | Mutation | JWT + `admin` |
| `deactivateUser` | Mutation | JWT + `admin` |

Cuentas demo tras el seed: ver [`docs/auth-y-roles.md`](docs/auth-y-roles.md).

### Ejemplos rápidos

```graphql
query Health { health }

query Me {
  me { id email fullName roles }
}

query Users($paginationInput: PaginationInput) {
  users(paginationInput: $paginationInput) {
    id email fullName roles isActive
  }
}

mutation UpdateRoles($id: ID!, $updateRolesInput: UpdateRolesInput!) {
  updateUserRoles(id: $id, updateRolesInput: $updateRolesInput) {
    id roles
  }
}
```

### Reglas de negocio (users)

- `signup` → siempre rol `student`.
- Password 8–16; email único.
- `admin` no se quita su propio rol admin ni se auto-desactiva.
- `logout` / `deactivateUser` invalidan JWT vía `tokenVersion`.
- Listar usuarios: autenticados. Crear/modificar/desactivar: solo `admin`.
- Eliminar un usuario es un borrado lógico (`deactivateUser`) para conservar su historial; `updateUser(isActive: true)` lo reactiva.
- Cambiar la contraseña o desactivar con `updateUser` también invalida los JWT.

---

## Operaciones GraphQL (bookings)

| Operación | Tipo | Auth |
|---|---|---|
| `createBooking` | Mutation | JWT + `student` |
| `myBookings` / `booking(id)` | Query | JWT (participante; admin ve cualquiera en `booking`) |
| `allBookings` | Query | JWT + `admin` |
| `updateBooking` / `deleteBooking` | Mutation | estudiante dueño o `admin` |
| `confirmBooking` / `completeBooking` | Mutation | tutor dueño o `admin` |
| `cancelBooking` | Mutation | participante o `admin` |

Detalle, ejemplos y reglas: [`docs/bookings.md`](docs/bookings.md).

---

## Operaciones GraphQL (reviews)

| Operación | Tipo | Auth |
|---|---|---|
| `createReview` | Mutation | JWT + `student` dueño, reserva `COMPLETED` |
| `review(id)` / `tutorReviews` / `myReviews` | Query | JWT |
| `reviewByBooking` | Query | participante o `admin` |
| `allReviews` | Query | JWT + `admin` |
| `updateReview` / `deleteReview` | Mutation | autor o `admin` |

Además, `Booking.review` y `Review.booking` conectan ambos módulos.

### Evidencias para revisar las funcionalidades

- Colección Postman: [`postman/TutorLink-GraphQL.postman_collection.json`](postman/TutorLink-GraphQL.postman_collection.json)
- Fragments y operaciones: [`graphql/demo.graphql`](graphql/demo.graphql)
- Guía paso a paso y casos de error: [`docs/reviews.md`](docs/reviews.md)

---

## Manejo de errores

Todos los errores llegan en `errors[]` con un `extensions.code` estable. En errores de validación,
`extensions.details` lista cada campo inválido. Nunca se devuelven stacktraces.

| `code` | Cuándo |
|---|---|
| `BAD_REQUEST` | Validación de input o regla de negocio |
| `UNAUTHENTICATED` | Falta el JWT o no es válido |
| `FORBIDDEN` | Rol insuficiente o recurso ajeno |
| `NOT_FOUND` | El recurso no existe |
| `CONFLICT` | Duplicado o cruce de horario |
| `INTERNAL_SERVER_ERROR` | Fallo inesperado (el detalle solo queda en los logs) |

---

## Dificultades y alcance no desarrollado

- `TutorProfile` y `Subject` del REST no se portaron: la reserva relaciona dos `User` y guarda la materia como texto. Por eso no se valida que el tutor dicte esa materia.
- El enunciado menciona reacciones; no hacen parte del dominio TutorLink y no se implementaron.
- No hay migraciones de base de datos: el esquema se crea con `DB_SYNCHRONIZE=true`.
- Validar los cruces consultando y luego insertando permite reservas duplicadas con peticiones simultáneas; se resolvió con transacciones y bloqueo de filas.

---

## Flujo de Git del equipo

- **`dev`**: integración continua. Todas las PRs apuntan aquí.
- **`main`**: solo al cerrar el taller.
- Track A (cerrado en código de users/auth/seed):
  - `feature/graphql-typeorm-setup`
  - `feature/user-auth-infrastructure`
  - `feature/user-auth-operations`
  - `feature/seed-and-user-docs`

B y C: branches desde `dev` actualizado (`feature/bookings`, `feature/reviews-docs`).

---

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm run start:dev` | API en watch |
| `pnpm run build` | Compilar a `dist/` |
| `pnpm run start:prod` | Correr build |
| `pnpm run lint` | oxlint |
| `pnpm run test` | Unit tests (Vitest) |
| `pnpm run test:e2e` | E2E |

Los E2E necesitan PostgreSQL y las variables de entorno **exportadas en la terminal** (por ejemplo `set -a; source .env; set +a`).
Ejecutan `runSeed`, que **borra los datos** de la base configurada: no apuntarlos a producción.

---

## Estructura relevante

```text
src/
├── main.ts
├── app.module.ts          # Config + GraphQL + TypeORM + User + Seed
├── app.resolver.ts        # health
├── schema.gql
├── common/dto/pagination.input.ts
├── user/                  # auth, roles, CRUD GraphQL
├── booking/               # módulo principal
├── review/                # módulo relacionado
└── seed/                  # runSeed (admin + demos)
docs/
├── alcance-taller.md
├── auth-y-roles.md
├── bookings.md
├── despliegue.md
└── reviews.md
graphql/demo.graphql       # fragments y operaciones de demo
postman/                   # colección de evidencias
```

Para Booking/Review: importar `UserModule` y reutilizar `@Auth()` / `@GetUser()` / `UserService`.
