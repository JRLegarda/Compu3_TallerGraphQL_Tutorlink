# Autenticación, roles y seed

Guía del track A (users/auth) para el equipo y la sustentación.

## Roles

| Rol GraphQL / DB | Equivalencia enunciado | Qué puede hacer |
|---|---|---|
| `admin` | superadmin | Todo lo autenticado + `updateUserRoles` + `deactivateUser` |
| `student` | usuario regular | `me`, `logout`, `users`, `user`; crear cuenta vía `signup` |
| `tutor` | dominio TutorLink | Mismo acceso autenticado que student (por ahora); B/C lo usarán en bookings |

Nuevos registros (`signup`) siempre reciben `[student]`.

## JWT

1. `signup` o `login` → respuesta incluye `token` (expira según `JWT_EXPIRES_IN`, default `1h`).
2. Enviar en cada operación protegida:

```http
Authorization: Bearer <token>
```

3. El payload incluye `id`, `email` y `tokenVersion`.
4. `logout` y `deactivateUser` incrementan `tokenVersion` → el JWT anterior deja de ser válido.

Implementación: `JwtStrategy` + `GraphQlAuthGuard` (lee `req` del context GraphQL) + `@Auth(...roles)`.

## Seed (destructivo)

Mutation pública protegida por clave (no por JWT):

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

`key` debe coincidir con `SEED_KEY` en `.env`.

### Qué carga

| Usuario | Email (default) | Password | Roles |
|---|---|---|---|
| Admin | `ADMIN_EMAIL` (`admin@tutorlink.com`) | `ADMIN_PASSWORD` | `admin` |
| Estudiante | `ana@example.com` | `Secreta123` | `student` |
| Estudiante | `luis@example.com` | `Secreta123` | `student` |
| Tutor | `tutor1@example.com` | `Secreta123` | `tutor` |
| Tutor | `tutor2@example.com` | `Secreta123` | `tutor` |

**Importante:** `runSeed` borra todos los users actuales. Cuando existan bookings/reviews, el seed deberá borrar esas tablas primero (orden FK).

## Flujo recomendado de demo

1. `runSeed(key: ...)`
2. `login` con el admin → copiar token
3. Header `Authorization: Bearer …`
4. `users` / `me`
5. `updateUserRoles` sobre un student (p. ej. agregar `tutor`)
6. `logout` y comprobar que el token viejo falla en `me`
