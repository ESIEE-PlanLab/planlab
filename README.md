# Planlab

This is a test !

- Frontend: React
- Calendar: React
- Backend:  Spring
- Database: Postgres

## Run

### Prerequisite

- Docker
- Docker compose

### Secrets

You have to provide a password for the database. To do that, create a file called `db_password.txt` inside the directory `secrets` at the project root. If the directory does not exists, make it.

```shell
mkdir secrets
echo your_password > secrets/db_password.txt
```

### Run it for the first time

```shell
docker compose up -d --build
```

You can then access the app : `localhost:8080`

### Run it

```shell
docker compose up -d
```

### Stop it 

```shell
docker compose down
```

You can add `-v` at the end to remove the volumes and delete all the data.

### Dev profile

There is a dev profile you can add with docker compose to access a way to manage the databse with adminer :

```shell
docker compose --profile dev up -d --build
```

You can then access adminer : `localhost:8081`

You will also have to stop it with the dev profile :

```shell
docker compose --profile dev down
``` 

