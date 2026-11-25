# PlanLab · Frontend

Interface React et Vite reliée au backend Spring Boot existant. Le planning utilise React Big Schedule 9.0.3.

## Démarrage

Avec Node.js 20.19+ ou 22.12+, depuis la racine du dépôt :

```powershell
cd frontend
npm ci
npm run dev
```

Ouvrez l’adresse affichée par Vite (par défaut `http://localhost:5173`). Pour tester avec les données du serveur, lancez le backend et PostgreSQL selon [son README](../backend/README.md). Le frontend appelle `http://localhost:8080/api` par défaut. Si l’API utilise une autre adresse, créez `frontend/.env.local`, puis relancez Vite :

```dotenv
VITE_API_URL=http://localhost:8081/api
```

Pour un essai autonome, cliquez sur **Mode démo**. Les projets et les tâches d’exemple ainsi que les modifications de démo sont conservés dans un espace de stockage propre à ce mode et n’entraînent aucun appel à l’API.

## Parcours de test

1. Dans **Projets**, créez un projet, puis une tâche de gestion et une tâche expérimentale.
2. Dans la fiche du projet, choisissez **Voir dans le planning**. Planifiez la tâche expérimentale, saisissez ses dates incluses et, si besoin, les noms des personnes séparés par des virgules.
3. Ajoutez un second créneau à la même tâche depuis **Planifier un créneau**. Filtrez par projet, personne ou statut et changez de période avec les vues **Semaine**, **Mois** et **Semestre**. Le semestre affiche six colonnes mensuelles.
4. Ouvrez un créneau pour modifier le statut de la tâche ou ses dates. En semaine et au mois, vous pouvez aussi déplacer ou redimensionner le créneau, puis confirmer ou annuler la modification. Un créneau partagé apparaît sur chaque ligne concernée.
5. Rechargez la page pour vérifier la conservation des créneaux. En mode démo, rouvrez **Mode démo** après le rechargement.

En mode API, les projets, les tâches et leurs statuts sont enregistrés sur le serveur. Les créneaux et les affectations restent dans le stockage local de l’adresse du frontend et sont associés à l’URL de l’API. Les comptes, droits, dépendances, absences, surcharges et clôtures nécessitent des données et des règles que le backend fourni n’expose pas.

```powershell
npm run build
```
