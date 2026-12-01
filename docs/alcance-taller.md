# Alcance del taller GraphQL (TutorLink)

Documento de referencia frente al enunciado `2026B-CI3-TallerGraphQL.pdf` y al dominio REST de TutorLink.

## Requisitos del enunciado → este proyecto

| Requisito | Cómo se cubre |
|---|---|
| Traducir API REST existente a GraphQL | Base: TutorLink Nest REST. Este repo es la versión GraphQL. |
| Gestión de usuarios + roles (superadmin / regular) | Roles `admin` / `student` (equivalentes). Ops GraphQL en `UserResolver`. |
| Auth JWT + protección de operaciones | Passport JWT + `GraphQlAuthGuard` + `@Auth()`. Context GraphQL expone `req`. |
| Módulo 1 (entidad principal + CRUD + ownership) | `Booking` (integrante B), reglas de TutorLink. |
| Relación con módulo 2 | `Review` ligado a bookings (integrante C). |
| Queries, mutations, fragments, errores | Code-first Nest/Apollo; fragments y evidencias en track C + docs. |
| README, evidencias, deploy en nube | README + `docs/auth-y-roles.md`; seed listo para demos; deploy al cierre. |

## Reglas de negocio TutorLink a preservar

1. Registro/login con JWT; usuarios nuevos como `student`.
2. Solo `admin` gestiona roles y desactivación de usuarios.
3. Bookings con ownership (estudiante/tutor) y estados (`PENDING` → `CONFIRMED` → `COMPLETED` / `CANCELLED`).
4. Reviews solo sobre bookings `COMPLETED` propios, una por reserva.
5. Validaciones de entrada con `class-validator` (whitelist + forbidNonWhitelisted).

## Estilo de implementación (clase GraphQL)

Seguir `2026-2-graphql-basics`:

- `GraphQLModule` + `ApolloDriver` + `autoSchemaFile`
- Resolvers + `@Query` / `@Mutation`
- Entidades con `@ObjectType()` / `@Field()`
- Inputs con `@InputType()`
- Auth vía guard GraphQL que lee `req` del context

## Branching

- Integrar siempre contra **`dev`**.
- **`main`** únicamente al finalizar el taller.
