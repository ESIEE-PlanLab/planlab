# Planlab

## Technical Stack 

- Frontend: React
- Calendar: BigSchedule
- Backend:  Spring
- Database: Postgres

## Setup

### Prerequisite

- Docker
- Docker compose

### Secrets

You have to provide a password for the database. To do that, create a file called `db_password.txt` inside the directory `secrets` at the project root. If the directory does not exists, make it.

```shell
mkdir secrets
echo your_password > secrets/db_password.txt
```

### Scripts

The `scripts` directory contains shortcuts for the Docker commands. They work from any directory.

Make the scripts executable (once):

```shell
chmod +x scripts/pl*
```

Add the `scripts` directory to your `PATH`, replacing `/path/to/planlab` with the project path (`pwd` at the project root):

- **Bash**: add to `~/.bashrc`, then run `source ~/.bashrc`

  ```shell
  export PATH="/path/to/planlab/scripts:$PATH"
  ```

- **Zsh**: add to `~/.zshrc`, then run `source ~/.zshrc`

  ```shell
  export PATH="/path/to/planlab/scripts:$PATH"
  ```

- **Fish**: run once

  ```shell
  fish_add_path /path/to/planlab/scripts
  ```

Check with `type plup`.

## Run

| Command | Description | Docker equivalent |
|---|---|---|
| `plup <dev\|prod> [--build]` | Start an environment | `docker compose <files> up -d [--build]` |
| `plbuild <dev\|prod> [service...]` | Build the images | `docker compose <files> build [service...]` |
| `pldown [-v]` | Stop the running environment (`-v` also removes the volumes) | `docker compose <files> down [-v]` |
| `plrestart <service>` | Restart a service of the running environment | `docker compose <files> restart <service>` |
| `pllogs [service]` | Follow the logs of the running environment | `docker compose <files> logs -f --tail=100 [service]` |
| `plclean <dev\|prod>` | Delete the database data | `docker compose <files> down` then `docker volume rm <project>_pgdata` |
| `plfullclean <dev\|prod>` | Delete all the volumes | `docker compose <files> down -v --remove-orphans` |
| `plexec <service> [command]` | Open a shell (or run a command) in a service of the running environment | `docker compose <files> exec <service> [command]` |

`<files>` depends on the environment:

- `dev`: `-f compose.dev.yaml`
- `prod`: `-f deploy/compose.yaml -f compose.build.yaml --project-directory .`

`plup` remembers the started environment in a `.plenv` file, used by `pldown`, `plrestart`, `pllogs` and `plexec`.

Once started, the app is available at `localhost:8080`.

## Environment

There are two environments. Only one can run at a time. In both, the app is available at `localhost:8080`.

### Development (`dev`)

File: `compose.dev.yaml`. Used to work on the code.

- **proxy**: Nginx, the only exposed service. It forwards `/` to the Vite server and `/api` to the backend.
- **frontend**: Vite development server. The source code is mounted into the container, so changes are applied instantly in the browser (hot reload).
- **backend**: Spring Boot started with Maven. The source code is mounted into the container: run `plrestart backend` to recompile and apply your changes.
- **db**: PostgreSQL, not exposed, with its data kept in a volume.

Each container is accessible, it can be useful for debugging. To go into a running container, use `plexec`.

### Production (`prod`)

Used to check the application locally, exactly as it will run on the server. It combines two files:

- `deploy/compose.yaml`: the production configuration, delivered to the client in each release. The images are downloaded from GitHub Container Registry.
- `compose.build.yaml`: local changes only. The images are built from the source code (tagged `:local`) instead of being downloaded, and the containers do not restart with Docker.

The services:

- **frontend**: the static files are built during the image build and served by Nginx, which also forwards the `/api` requests to the backend. It is the only exposed service.
- **backend**: the application is packaged as a JAR and runs on a slim Java runtime image (JRE only).
- **db**: PostgreSQL, not exposed, with its data kept in a volume.

The code is copied into the images instead of being mounted: rebuild with `plup prod --build` after a change.
