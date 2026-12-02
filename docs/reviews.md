# Reviews, fragments y evidencias

Módulo relacionado del enunciado: la reseña (calificación + comentario) de una reserva completada.

## Modelo y relación

| Campo de `Review` | Tipo | Nota |
|---|---|---|
| `id` | `ID!` | UUID |
| `rating` | `Int!` | 1 a 5 |
| `comment` | `String!` | 3 a 500 caracteres |
| `student` | `User!` | Autor |
| `booking` | `Booking` | 1:1. `null` si quien consulta no participa ni es admin |
| `createdAt` / `updatedAt` | `DateTime!` | |

La relación se recorre en ambos sentidos con *field resolvers*: `Review.booking` y `Booking.review`.
El tutor reseñado es `booking.tutor`, así que no se duplica en la reseña (el REST guardaba
`tutorProfile`).

## Operaciones

| Operación | Tipo | Quién |
|---|---|---|
| `createReview(createReviewInput)` | Mutation | rol `student`, dueño de una reserva `COMPLETED` |
| `review(id)` | Query | autenticado |
| `tutorReviews(tutorId, paginationInput)` | Query | autenticado; incluye `average` y `count` |
| `myReviews(paginationInput)` | Query | autenticado (escritas o recibidas) |
| `reviewByBooking(bookingId)` | Query | participante o admin; `null` si no hay reseña |
| `allReviews(paginationInput)` | Query | admin |
| `updateReview(id, updateReviewInput)` | Mutation | autor o admin |
| `deleteReview(id)` | Mutation | autor o admin |

```graphql
input CreateReviewInput {
  bookingId: ID!
  rating: Int!
  comment: String!
}

# Ambos opcionales; se exige al menos uno y no se admite null
input UpdateReviewInput {
  rating: Int
  comment: String
}
```

Eliminar una reserva elimina su reseña (`ON DELETE CASCADE`).

## Fragments

Definidos en [`graphql/demo.graphql`](../graphql/demo.graphql):

| Fragment | Sobre | Compone | Usado en |
|---|---|---|---|
| `UserFields` | `User` | | `ListUsers`, `BookingFields`, `ReviewDetailFields`, `TutorReviews` |
| `BookingFields` | `Booking` | `UserFields` | operaciones de bookings y `ReviewDetailFields` |
| `ReviewFields` | `Review` | | `MyBookings`, `BookingWithReview`, `ReviewByBooking`, `TutorReviews`, `UpdateReview`, `ReviewDetailFields` |
| `ReviewDetailFields` | `Review` | `ReviewFields`, `UserFields`, `BookingFields` | `CreateReview`, `GetReview`, `MyReviews`, `AllReviews` |

GraphQL rechaza documentos con fragments sin usar. Por eso se debe pegar el archivo **completo** y
elegir la operación, no copiar operaciones sueltas con todos los fragments.

## Cómo probar

Primero levantar la API como indica el [README](../README.md).

### Opción A: Postman (recorrido automático)

1. Importar `postman/TutorLink-GraphQL.postman_collection.json`.
2. Revisar las variables de la colección: `baseUrl` (local o nube), `seedKey`, `adminEmail`,
   `adminPassword`.
3. Ejecutar la colección completa en orden (*Run collection*). Los tokens e ids se guardan solos.

La carpeta 1 ejecuta `runSeed`, que **borra los datos**. Los requests que empiezan por `ERROR` pasan
cuando la API devuelve el código esperado. Cada request incluye solo los fragments que usa.

### Opción B: GraphiQL

Pegar `graphql/demo.graphql` completo en `/graphql`. Las variables van en el panel *Variables* y el
token en *Headers*: `{ "Authorization": "Bearer <token>" }`.

| # | Operación | Token | Variables |
|---|---|---|---|
| 1 | `RunSeed` | ninguno | `{ "key": "mi-clave-seed" }` |
| 2 | `Login` (ana y tutor1) | ninguno | `{ "loginInput": { "email": "ana@example.com", "password": "Secreta123" } }` |
| 3 | `ListUsers` | ana | copiar el id de `tutor1@example.com` |
| 4 | `CreateBooking` | ana | `{ "createBookingInput": { "tutorId": "<ID_TUTOR1>", "subjectName": "Cálculo I", "startAt": "2030-03-10T14:00:00.000Z", "endAt": "2030-03-10T15:00:00.000Z" } }` |
| 5 | `ConfirmBooking` y `CompleteBooking` | tutor1 | `{ "id": "<ID_BOOKING>" }` |
| 6 | `CreateReview` | ana | `{ "createReviewInput": { "bookingId": "<ID_BOOKING>", "rating": 5, "comment": "Explica muy claro" } }` |
| 7 | `BookingWithReview` | ana o tutor1 | `{ "id": "<ID_BOOKING>" }` |
| 8 | `TutorReviews` | cualquiera | `{ "tutorId": "<ID_TUTOR1>" }` |
| 9 | `UpdateReview` / `DeleteReview` | ana o admin | `{ "id": "<ID_REVIEW>", "updateReviewInput": { "rating": 4 } }` |

### Opción C: pruebas automáticas

`pnpm run test:e2e` (ver la advertencia del README: borra los datos). `test/review.e2e-spec.ts`
ejecuta las operaciones de `graphql/demo.graphql`.

## Casos de error

| Escenario | Cómo reproducirlo | `extensions.code` |
|---|---|---|
| Sin token | `CreateReview` sin header | `UNAUTHENTICATED` |
| Rol incorrecto | `CreateReview` como tutor; `AllReviews` como estudiante | `FORBIDDEN` |
| Reserva ajena | `CreateReview` como Luis sobre una reserva de Ana | `FORBIDDEN` |
| Reserva no `COMPLETED` | `CreateReview` antes de `CompleteBooking` | `BAD_REQUEST` |
| Reseña duplicada | `CreateReview` dos veces (también simultáneas) | `CONFLICT` |
| Input inválido | `rating: 9`, comentario de 1 carácter, id no UUID | `BAD_REQUEST` |
| Reserva o reseña inexistente | UUID que no existe | `NOT_FOUND` |
| Editar o borrar reseña ajena | `UpdateReview` como Luis | `FORBIDDEN` |

Ejemplo de respuesta:

```json
{
  "errors": [
    {
      "message": "This booking already has a review",
      "path": ["createReview"],
      "extensions": { "code": "CONFLICT", "status": 409 }
    }
  ],
  "data": null
}
```

## Limitación conocida

`Booking.review` hace una consulta por cada reserva listada (N+1). Con la paginación por defecto
(10) es aceptable; la mejora sería un DataLoader.
