# Installing PlanLab

## Prerequisites

- A Linux server with Docker and the Docker Compose plugin
- Access to `ghcr.io` to download the images

## First installation

1. Extract the archive and go into the folder:

   ```shell
   tar xzf planlab-<version>.tar.gz
   cd planlab-<version>
   ```

2. Create the configuration file, then adjust the port if needed:

   ```shell
   cp .env.example .env
   ```

3. Create the database password:

   ```shell
   mkdir secrets
   echo 'a_strong_password' > secrets/db_password.txt
   chmod 600 secrets/db_password.txt
   ```

4. Start PlanLab:

   ```shell
   docker compose up -d --wait
   ```

PlanLab is available on the port set in `.env` (8080 by default). The database schema is created automatically at the first start.

## Update

1. Back up the database:

   ```shell
   docker compose exec db pg_dump -U postgres planlab > backup-$(date +%F).sql
   ```

2. In `.env`, set `PLANLAB_VERSION` to the new version.

3. Download the new images and restart:

   ```shell
   docker compose pull
   docker compose up -d --wait
   ```

The database is migrated automatically when the backend starts. The data is kept in the `pgdata` volume.

## Useful commands

| Command | Description |
|---|---|
| `docker compose ps` | State of the services |
| `docker compose logs -f backend` | Follow the logs of the backend |
| `docker compose down` | Stop PlanLab (the data is kept) |