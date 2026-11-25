# PlanLab – backend minimal

Squelette Spring Boot 3.3 / Java 21 

## Lancer

Avec un PostgreSQL accessible :
```
mvn spring-boot:run
```
Variables : `DB_URL` (défaut `jdbc:postgresql://localhost:5432/planlab`), `DB_USER`, `DB_PASSWORD` (défaut `planlab`/`planlab`),
`SERVER_PORT` (défaut `8080`).

## Base de données

Scripts dans `backend/db/`, à lancer depuis la racine du dépôt (mot de passe `planlab`) :
```
psql -h localhost -U planlab -d planlab -f backend/db/init.sql # (re)crée les tables, efface les données
psql -h localhost -U planlab -d planlab -f backend/db/data.sql # remplace les données par les exemples
```

## API

| Méthode | URL | Corps |
|---|---|---|
| GET | `/api/projects` | |
| POST | `/api/projects` | `{"nom": "...", "description": "..."}` |
| GET | `/api/projects/{id}` | |
| GET | `/api/projects/{id}/taches` | |
| POST | `/api/projects/{id}/taches` | `{"nom": "...", "type": "GESTION" \| "EXPERIMENTALE"}` |
| PATCH | `/api/taches/{id}` | `{"statut": "A_FAIRE" \| "EN_COURS" \| "TERMINEE"}` |

Exemple de tâche renvoyée : `{"id":1,"nom":"Montage","type":"EXPERIMENTALE","statut":"A_FAIRE","projectId":1}`
