# Autenticación, roles y seed

## 1. Roles

| Rol (GraphQL / base de datos) | Equivalente en el enunciado | Qué puede hacer |
|---|---|---|
| `ADMIN` / `admin` | Superadmin | Todo lo autenticado; administra usuarios (`createUser`, `updateUser`, `updateUserRoles`, `deactivateUser`); ve todas las reservas (`allBookings`) y reseñas (`allReviews`); confirma o completa reservas de cualquier tutor; elimina reservas y reseñas de cualquiera |
| `STUDENT` / `student` | Usuario regular | Crea reservas (`createBooking`) y reseñas (`createReview`) sobre sus propias reservas; edita sus reservas pendientes y elimina las pendientes o canceladas; consulta sus reservas y reseñas |
| `TUTOR` / `tutor` | Dominio TutorLink | Confirma y completa reservas en las que es el tutor; cancela sus reservas; consulta sus reservas y las reseñas que recibió |

Los registros nuevos (`signup`) reciben siempre el rol `student`. Un usuario puede tener varios roles (por ejemplo, `student` y `tutor`).

Reglas de administración:
- El admin no puede quitarse a sí mismo el rol `admin`.
- El admin no puede desactivarse a sí mismo.

## 2. JWT

1. `signup` o `login` devuelven un `token`. Expira según `JWT_EXPIRES_IN` (por defecto `1h`).
2. Cada operación protegida debe enviar el encabezado:

```http
Authorization: Bearer <token>
```

3. El payload contiene `id`, `email` y `tokenVersion`.
4. `logout`, `deactivateUser` y cualquier cambio de contraseña o desactivación con `updateUser` incrementan `tokenVersion`. Los tokens anteriores dejan de ser válidos.

Implementación: `JwtStrategy` valida el token y que el usuario siga activo; `GraphQlAuthGuard` lee `req` del contexto GraphQL; `UserRoleGuard` comprueba los roles declarados con `@Auth(...roles)`.

## 3. Seed (destructivo)

`runSeed` es una mutación pública protegida por una clave, no por JWT:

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

`key` debe coincidir con `SEED_KEY` del entorno. El seed borra, en orden de llaves foráneas, `review`, `booking` y `user`, y después carga las cuentas demo.

### Cuentas cargadas

| Usuario | Correo | Contraseña | Roles |
|---|---|---|---|
| Admin | `ADMIN_EMAIL` (por defecto `admin@tutorlink.com`) | `ADMIN_PASSWORD` | `admin` |
| Estudiante | `ana@example.com` | `Secreta123` | `student` |
| Estudiante | `luis@example.com` | `Secreta123` | `student` |
| Tutor | `tutor1@example.com` | `Secreta123` | `tutor` |
| Tutor | `tutor2@example.com` | `Secreta123` | `tutor` |

Estas contraseñas son públicas. El seed no debe ejecutarse en un entorno con datos reales.

## 4. Flujo recomendado de demostración

1. `runSeed` con la clave de `SEED_KEY`.
2. `login` con el admin y copiar el token.
3. Enviar el token en `Authorization: Bearer …`.
4. Consultar `me` y `users`.
5. `updateUserRoles` sobre un `student` para agregarle el rol `tutor`.
6. `logout` y comprobar que el token anterior falla en `me`.

El flujo completo de reservas y reseñas está en [`bookings.md`](bookings.md) y [`reviews.md`](reviews.md).
