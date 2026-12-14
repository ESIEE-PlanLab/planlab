# Planlab

CI unit tests.

This project is an university project for EMGCU laboratory.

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
