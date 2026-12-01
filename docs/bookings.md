# Bookings (módulo principal)

Reserva de tutoría entre un estudiante y un tutor. Corresponde al "Módulo 1" del enunciado.

## Modelo

En el REST, `Booking` depende de `TutorProfile` y `Subject`. Esos módulos no se portaron: aquí
`student` y `tutor` son `User`, y la materia es el texto `subjectName`.

| Campo | Tipo | Nota |
|---|---|---|
| `id` | `ID!` | UUID |
| `student` / `tutor` | `User!` | Participantes |
| `subjectName` | `String!` | 2 a 100 caracteres |
| `startAt` / `endAt` | `DateTime!` | ISO 8601 |
| `status` | `BookingStatus!` | Inicia en `PENDING` |
| `createdAt` | `DateTime!` | |

## Estados

```text
PENDING ──confirmBooking──▶ CONFIRMED ──completeBooking──▶ COMPLETED
   │                            │
   └────────cancelBooking───────┴──▶ CANCELLED
```

## Operaciones

| Operación | Tipo | Quién |
|---|---|---|
| `createBooking(createBookingInput)` | Mutation | rol `student` |
| `myBookings(filter)` | Query | autenticado (donde participa) |
| `booking(id)` | Query | participante o admin |
| `allBookings(filter)` | Query | admin |
| `updateBooking(id, updateBookingInput)` | Mutation | estudiante dueño o admin, solo `PENDING` |
| `confirmBooking(id)` | Mutation | tutor dueño o admin |
| `cancelBooking(id)` | Mutation | participante o admin |
| `completeBooking(id)` | Mutation | tutor dueño o admin |
| `deleteBooking(id)` | Mutation | estudiante dueño (`PENDING`/`CANCELLED`) o admin |

`filter` acepta `status`, `limit` (default 10) y `skip`.

### Tipos de entrada

```graphql
input CreateBookingInput {
  tutorId: ID!
  subjectName: String!
  startAt: DateTime!
  endAt: DateTime!
}

# Todos opcionales; se exige al menos uno y no se admite null
input UpdateBookingInput {
  tutorId: ID
  subjectName: String
  startAt: DateTime
  endAt: DateTime
}
```

## Reglas

- `startAt` en el futuro y `endAt` posterior a `startAt`.
- El tutor debe existir, estar activo, tener rol `tutor` y ser distinto del estudiante.
- Un tutor no puede tener dos reservas activas (`PENDING`/`CONFIRMED`) que se crucen.
  Rangos contiguos (14–15 y 15–16) son válidos.
- Al confirmar se revalida el cruce contra las reservas `CONFIRMED`.
- Crear, editar y cambiar de estado ocurre en una transacción con bloqueo de filas, así dos
  peticiones simultáneas no pueden reservar la misma franja.

## Ejemplo (happy path)

```graphql
# Con el token de ana@example.com. El id del tutor sale de: query { users { id email roles } }
mutation {
  createBooking(createBookingInput: {
    tutorId: "<ID_TUTOR1>"
    subjectName: "Cálculo I"
    startAt: "2030-03-10T14:00:00.000Z"
    endAt: "2030-03-10T15:00:00.000Z"
  }) {
    id
    status
    tutor { fullName }
  }
}

# Con el token de tutor1@example.com
mutation { confirmBooking(id: "<ID_BOOKING>") { status } }
mutation { completeBooking(id: "<ID_BOOKING>") { status } }
```

## Errores

| Caso | `extensions.code` |
|---|---|
| Sin token o token inválido | `UNAUTHENTICATED` |
| Rol incorrecto o reserva ajena | `FORBIDDEN` |
| Fechas inválidas, tutor no válido, transición no permitida | `BAD_REQUEST` |
| Reserva o tutor inexistente | `NOT_FOUND` |
| Cruce de horario | `CONFLICT` |
