# Installing PlanLab

## Prerequisites

- A Linux server (x86_64) with Docker and the Docker Compose plugin
- Either access to `ghcr.io` to download the images, or the `planlab-images-<version>.tar.gz` archive of the release

The bundle contains `compose.yaml`, `INSTALL.md` and `.env.example`. The last one is a hidden file: list it with `ls -a`.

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

4. Without internet access only: load the images from the archive of the release:

   ```shell
   docker load -i ../planlab-images-<version>.tar.gz
   ```

5. Start PlanLab:

   ```shell
   docker compose up -d --wait
   ```

PlanLab is available on the port set in `.env` (8080 by default). The database schema is created automatically at the first start.

## Update

Each archive installs one fixed version of PlanLab. To update, install the new archive next to the current one and reuse your configuration.

1. Back up the database, from the current folder:

   ```shell
   docker compose exec db pg_dump -U postgres planlab > ../backup-$(date +%F).sql
   ```

2. Extract the new archive, then copy your configuration and password into it:

   ```shell
   cd ..
   tar xzf planlab-<new-version>.tar.gz
   cp planlab-<current-version>/.env planlab-<new-version>/
   cp -r planlab-<current-version>/secrets planlab-<new-version>/
   ```

3. Without internet access only: load the new images:

   ```shell
   docker load -i planlab-images-<new-version>.tar.gz
   ```

4. Start the new version:

   ```shell
   cd planlab-<new-version>
   docker compose up -d --wait
   ```

The containers of the previous version are replaced, and the data is kept in the `pgdata` volume. The database is migrated automatically when the backend starts.

To go back to the previous version, run `docker compose up -d --wait` from its folder. If the new version changed the database, restore the backup first.

## Useful commands

| Command | Description |
|---|---|
| `docker compose ps` | State of the services |
| `docker compose logs -f backend` | Follow the logs of the backend |
| `docker compose down` | Stop PlanLab (the data is kept) |