# Despliegue

La aplicación se empaqueta con el `Dockerfile` del repositorio. `render.yaml` describe el servicio
web y la base PostgreSQL en Render.

## Pasos en Render

1. Subir la rama a desplegar a GitHub.
2. En Render: **New → Blueprint**, elegir el repositorio y la rama.
3. Completar los secretos: `SEED_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (8 a 16 caracteres) y
   `ADMIN_FULL_NAME`.
4. Cuando el servicio quede en *Live*, abrir `https://<servicio>.onrender.com/graphql` (GraphiQL).
5. Ejecutar una vez `mutation { runSeed(key: "<SEED_KEY>") { message } }`.

URL desplegada: https://compu3-tallergraphql-tutorlink.onrender.com/graphql

`runSeed` borra los datos. La contraseña de las cuentas demo es pública en este repositorio, así que
el entorno desplegado es solo para demostración.

## Probar la imagen en local

```bash
docker build -t tutorlink-graphql .
docker run --rm -p 9000:9000 --env-file .env -e DB_HOST=<host-accesible-desde-docker> tutorlink-graphql
```

## Notas

- Con `NODE_ENV=production` el schema se genera en memoria.
- `DB_SSL=true` solo si la conexión a la base exige TLS (p. ej. una base externa).
- Limitación: no hay migraciones, por eso se despliega con `DB_SYNCHRONIZE=true`.
- En el plan gratuito, la primera petición tras un rato sin tráfico tarda mientras el servicio despierta.
