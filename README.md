# TutorLink GraphQL

API GraphQL de **TutorLink**, marketplace de tutorías universitarias. Este repositorio traduce a GraphQL la API REST del taller NestJS, manteniendo las reglas de negocio y usando el estilo Nest + Apollo visto en clase (`2026-2-graphql-basics`).

| | |
|---|---|
| **Curso** | Computación en Internet III |
| **Taller** | Backend GraphQL (Node.js + TypeScript) |
| **Branch base de desarrollo** | `dev` (`main` solo al cierre de la entrega) |
| **API desplegada** | [https://compu3-tallergraphql-tutorlink.onrender.com/graphql](https://compu3-tallergraphql-tutorlink.onrender.com/graphql) |
| **Playground local** | [http://localhost:9000/graphql](http://localhost:9000/graphql) |

**Documentación**

- [`docs/informe-entrega.md`](docs/informe-entrega.md) — informe completo de la entrega
- [`docs/alcance-taller.md`](docs/alcance-taller.md) — requisitos del enunciado y su implementación
- [`docs/auth-y-roles.md`](docs/auth-y-roles.md) — JWT, roles, seed y flujo de demostración
- [`docs/bookings.md`](docs/bookings.md) — módulo Booking: estados, reglas y operaciones
- [`docs/reviews.md`](docs/reviews.md) — módulo Review, fragments, evidencias y casos de error
- [`docs/despliegue.md`](docs/despliegue.md) — Docker y Render

---

## Objetivo del taller

Partir de una API REST existente y exponer la misma funcionalidad vía GraphQL:

- Gestión de usuarios con roles (`admin` ≈ superadmin, `student` ≈ usuario regular; `tutor` por dominio TutorLink).
- Autenticación/autorización con JWT.
- Módulo principal con CRUD y ownership (`Booking`).
- Módulo relacionado (`Review`, ligado a `Booking`).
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

## Estado del proyecto

### Implementado

- [x] Usuarios, roles (`admin`, `student`, `tutor`), JWT con invalidación por `tokenVersion` y guards por rol.
- [x] Administración de usuarios: `createUser`, `updateUser`, `updateUserRoles`, `deactivateUser`.
- [x] Módulo `Booking`: CRUD, flujo de estados, ownership y control de cruces de horario.
- [x] Módulo `Review`: CRUD, relación 1:1 con `Booking` y resolvers en ambos sentidos.
- [x] Fragments, colección Postman y casos de error documentados.
- [x] Errores GraphQL con códigos estables y sin stacktraces.
- [x] Seed destructivo protegido por clave.
- [x] Pruebas unitarias (`pnpm test`) y e2e (`pnpm run test:e2e`).
- [x] Docker y configuración de Render (`Dockerfile`, `render.yaml`).

### Despliegue

- [x] Desplegado en Render: [https://compu3-tallergraphql-tutorlink.onrender.com/graphql](https://compu3-tallergraphql-tutorlink.onrender.com/graphql). Verificado con introspección, `health`, `login` y `users`.
- [ ] Revisar la colección Postman completa contra la URL desplegada.

### Dominio TutorLink (REST → GraphQL)

| REST (Nest) | GraphQL (este repo) |
|---|---|
| Users, JWT y roles | `User`, `signup`, `login`, roles y guards |
| Bookings | `Booking` (módulo principal) |
| Reviews | `Review` (módulo relacionado) |
| TutorProfile y Subject | No portados; ver [Dificultades](#dificultades-y-alcance-no-desarrollado) |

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

## Flujo de Git

- **`dev`**: integración. Todas las ramas de trabajo se fusionan aquí por Pull Request.
- **`main`**: solo al cierre de la entrega.
- Las ramas de trabajo salen de `dev` actualizado y usan nombres `feature/<tema>`.
- Los commits siguen Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).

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
├── informe-entrega.md
└── reviews.md
graphql/demo.graphql       # fragments y operaciones de demo
postman/                   # colección de evidencias
```

Para Booking/Review: importar `UserModule` y reutilizar `@Auth()` / `@GetUser()` / `UserService`.
