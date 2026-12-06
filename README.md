# Campus Life Backend

REST API for Campus Life, served under `/api/v1`. Start it with `npm start` after setting the variables in `.env.example`.

`CLIENT_ORIGINS` is a comma-separated list of website addresses allowed to call the API, with no trailing slash. Restart the service after changing it.

Health check: GET /api/v1/health returns the service status.
