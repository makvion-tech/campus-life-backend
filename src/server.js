const env = require('./config/environment');
const app = require('./app');

app.listen(env.port, () => {
  console.log(`Campus Life API running on http://localhost:${env.port}/api/v1`);
});