# Planlab

This project is an university project for EMGCU laboratory.

## Setup

### Prerequisite

- Docker
- Docker compose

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
| `plup <env> [--build]` | Start an environment | `docker compose <file> up -d [--build]` |
| `plbuild <env> [service...]` | Build the images | `docker compose <file> build [service...]` |
| `pldown <env> [-v]` | Stop an environment (`-v` also removes its volumes) | `docker compose <file> down [-v]` |
| `plrestart <env> <service>` | Restart a service | `docker compose <file> restart <service>` |
| `pllogs <env> [service]` | Follow the logs | `docker compose <file> logs -f --tail=100 [service]` |
| `plclean <env>` | Delete the database data | `docker compose <file> down` then `docker volume rm <project>_pgdata` |
| `plfullclean <env>` | Delete all the volumes | `docker compose <file> down -v --remove-orphans` |
| `plexec <env> <service> [command]` | Open a shell (or run a command) in a service | `docker compose <file> exec <service> [command]` |

`<env>` is `dev` or `prod`, and `<file>` is `-f compose.dev.yaml` or `-f compose.prod.yaml`.

Both environments can run at the same time:

| Environment | File | App | Containers |
|---|---|---|---|
| `dev` | `compose.dev.yaml` | `localhost:8080` | `planlab-dev-*` |
| `prod` | `compose.prod.yaml` | `localhost:8081` | `planlab-prod-*` |
