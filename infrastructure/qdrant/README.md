# Local Qdrant for d21

This Compose project runs the current d21 release's local Qdrant service. It
uses the pinned `qdrant/qdrant:v1.20.2` image, binds REST to
`127.0.0.1:6333`, and stores vectors in the named Docker volume
`challenge_main_release_vectors`. A health check gates startup.

## First startup

From the repository root, create the private local environment file and set a
fresh API key in it:

```sh
cp infrastructure/qdrant/.env.example infrastructure/qdrant/.env
chmod 600 infrastructure/qdrant/.env
docker compose -f infrastructure/qdrant/compose.yaml up -d --wait
```

The `.env` file is Git-ignored. Never commit or print its key. The example file
contains placeholders only. Qdrant starts with empty storage. Removing the
`challenge_main_release_vectors` volume permanently deletes the local vectors.

Start the host backend from `d21/` with `pnpm server`. It loads the Qdrant
settings from `../infrastructure/qdrant/.env` when present and creates
`d21/data/sessions.sqlite` on first startup. For the frontend, run `pnpm dev`
in a second terminal. The default UI and API bind to loopback on ports 5185 and
3021.

## Verify and stop

```sh
curl -fsS http://127.0.0.1:6333/healthz
docker compose -f infrastructure/qdrant/compose.yaml ps
docker compose -f infrastructure/qdrant/compose.yaml logs --tail 50 qdrant
docker compose -f infrastructure/qdrant/compose.yaml down
```

`down` preserves the named volume. The service publishes no gRPC port and does
not depend on another project directory.
