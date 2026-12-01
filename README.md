# TutorLink GraphQL

API GraphQL de **TutorLink**, marketplace de tutorías universitarias. Este repositorio traduce a GraphQL la API REST del taller NestJS ([Compu3-TallerNest_TutorLink](https://github.com/)), manteniendo las reglas de negocio y usando el estilo Nest + Apollo visto en clase (`2026-2-graphql-basics`).

| | |
|---|---|
| **Curso** | Computación en Internet III |
| **Taller** | Backend GraphQL (Node.js + TypeScript) |
| **Branch base de desarrollo** | `dev` (`main` solo al cierre de la entrega) |
| **Playground** | `http://localhost:9000/graphql` |

---

Detalle del mapeo enunciado ↔ dominio TutorLink: [`docs/alcance-taller.md`](docs/alcance-taller.md).

## Objetivo del taller

Partir de una API REST existente y exponer la misma funcionalidad vía GraphQL:

- Gestión de usuarios con roles (`admin` ≈ superadmin, `student` ≈ usuario regular; se podrá extender con `tutor` según el dominio TutorLink).
- Autenticación/autorización con JWT.
- Módulo principal con CRUD y ownership (p. ej. reservas / bookings).
- Módulo relacionado (p. ej. reseñas / reviews) vinculado al principal.
- Consultas, mutaciones, fragments, validaciones y manejo de errores.
- README, evidencias de prueba y despliegue en nube.

---

## Stack

| Tecnología | Uso |
|---|---|
| NestJS 12 | Framework modular |
| GraphQL + Apollo (`@nestjs/graphql`, `@nestjs/apollo`) | API GraphQL code-first (`autoSchemaFile` → `src/schema.gql`) |
| TypeORM + PostgreSQL | Persistencia |
| Passport JWT + bcrypt | Auth (próximos PRs) |
| class-validator / class-transformer | Validación de inputs |
| pnpm | Gestor de paquetes |

Patrón de clase: resolvers (no controllers REST), `@InputType` / `@ObjectType`, `GraphQLModule` con `ApolloDriver`, guards GraphQL para JWT/roles.

---

## Estado actual del proyecto

### Hecho

- [x] Scaffold Nest + dependencias GraphQL, TypeORM, JWT, Passport, bcrypt.
- [x] `ConfigModule` global.
- [x] `GraphQLModule` (Apollo, schema en `src/schema.gql`, context con `req` para auth futura).
- [x] `TypeOrmModule` conectado a PostgreSQL (`DB_*`, `DB_SYNCHRONIZE`).
- [x] Query de salud `health` para verificar el playground.
- [x] Bootstrap en puerto `9000`, `ValidationPipe` global, CORS (sin REST de ejemplo).
- [x] `.env.example` y este README.

### En progreso / siguiente (track User + Auth)

- [x] Entidad `User`, roles, JWT strategy, `GraphQlAuthGuard` y decorators `@Auth` / `@GetUser`.
- [x] `UserModule` cableado (Passport + JwtModule + TypeORM); sin mutations aún.
- [ ] Mutations `signup` / `login` y operaciones admin de usuarios.
- [ ] Seed de usuarios demo.
- [ ] Módulos Booking y Review (otros integrantes).
- [ ] Fragments, colección de pruebas, deploy y docs finales.

### Dominio TutorLink (referencia REST → GraphQL)

| REST (Nest) | GraphQL (este repo) | Responsable |
|---|---|---|
| Users + JWT + roles | `User` module | Integrante A (base) |
| Bookings | Módulo principal | Integrante B |
| Reviews | Módulo relacionado | Integrante C |

---

## Requisitos

- Node.js **22 LTS** recomendado (evita warnings de engines con Node 25).
- pnpm
- PostgreSQL 14+ con una base vacía

Si pnpm bloquea scripts nativos (`ERR_PNPM_IGNORED_BUILDS` en `bcrypt`):

```bash
pnpm approve-builds
pnpm rebuild bcrypt
```

---

## Configuración

1. Instalar dependencias:

```bash
pnpm install
```

2. Copiar variables de entorno:

```bash
cp .env.example .env
```

Ajusta `DB_*` y `JWT_SECRET` a tu entorno local.

3. Asegúrate de que PostgreSQL esté corriendo y exista la base `DB_NAME`.

4. Arrancar en modo watch:

```bash
pnpm run start:dev
```

5. Abrir el playground: [http://localhost:9000/graphql](http://localhost:9000/graphql)

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto HTTP (default `9000`) |
| `DB_HOST` | Host de PostgreSQL |
| `DB_PORT` | Puerto DB (default `5432`) |
| `DB_NAME` | Nombre de la base |
| `DB_USERNAME` | Usuario DB |
| `DB_PASSWORD` | Password DB |
| `DB_SYNCHRONIZE` | `true` solo en desarrollo |
| `JWT_SECRET` | Secreto para firmar JWT (obligatorio cuando exista auth) |

---

## Operaciones GraphQL disponibles ahora

```graphql
query Health {
  health
}
```

Respuesta esperada: `{ "data": { "health": "ok" } }`.

El schema generado vive en [`src/schema.gql`](src/schema.gql) (no editar a mano; lo regenera Nest al arrancar).

---

## Flujo de Git del equipo

- **`dev`**: rama base de integración. Todas las feature branches y PRs apuntan a `dev`.
- **`main`**: solo al final del taller (entrega).
- Branches sugeridas del track A (users/auth/base):
  - `feature/graphql-typeorm-setup` (este PR)
  - `feature/user-auth-infrastructure`
  - `feature/user-auth-operations`
  - `feature/seed-and-user-docs`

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

---

## Estructura relevante

```text
src/
├── main.ts                 # bootstrap: puerto, ValidationPipe, CORS
├── app.module.ts           # Config + GraphQL + TypeORM + UserModule
├── app.resolver.ts         # query health
├── schema.gql              # schema generado (code-first)
└── user/
    ├── user.module.ts      # Passport JWT + TypeORM feature
    ├── entities/user.entity.ts
    ├── enums/user-role.enum.ts
    ├── strategies/jwt.strategy.ts
    ├── guards/             # GraphQlAuthGuard, UserRoleGuard
    └── decorators/         # Auth, RoleProtected, GetUser
```

Próximo: `UserService` + `UserResolver` (`signup` / `login` / CRUD admin).
