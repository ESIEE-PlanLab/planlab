# PlanLab · Interface React

## Développement avec Spring Boot et PostgreSQL

Depuis la racine du dépôt, avec Docker Desktop démarré et le secret de base de données configuré selon le [guide du projet](../README.md), lancez les services.

```powershell
docker compose -f compose.dev.yaml up -d
```

Ouvrez [PlanLab](http://localhost:8080). Nginx transmet les requêtes vers `/api/tasks` à Spring Boot. Le dossier `frontend/src` est monté dans le conteneur de développement. Si Vite conserve une ancienne version sous Windows, exécutez `docker compose -f compose.dev.yaml restart frontend`, puis rechargez la page.

## Organisation

- `src/App.jsx` charge les tâches du serveur à l’ouverture de la page.
- `src/pages/Tasks.jsx` permet de rechercher une tâche, de l’ouvrir ou de la supprimer après confirmation.
- `src/components/TaskForm.jsx` permet de créer et modifier les tâches. L’archivage est irréversible avec cette API.
- `src/pages/Planning.jsx` affiche React Big Schedule par type de tâche. Les vues semaine et mois permettent le déplacement et le redimensionnement avec confirmation.
- `src/services/taskService.js` centralise les appels HTTP. Docker définit `VITE_API_URL=/api`.
- `src/styles/styles.css` contient les styles.

## Données du planning

Chaque tâche dispose d’une seule date de départ et d’une durée estimée facultative. Une tâche sans date reste à planifier, sauf si elle est archivée. La grille arrondit les durées à la journée supérieure et affiche une journée si la durée est inconnue. Déplacer une tâche conserve la durée exacte. Redimensionner la barre enregistre une durée en jours entiers.

L’API actuelle ne fournit ni projets, ni affectations individuelles, ni créneaux multiples. Les anciennes données locales restent dans le navigateur d’origine. L’interface ne les lit plus et ne les transfère pas au serveur.

## Vérifications locales

Depuis le dossier `frontend`, avec Node.js et npm installés, exécutez les commandes suivantes. Les tests simulent les requêtes HTTP.

```powershell
npm ci
npm test
npm run build
```
