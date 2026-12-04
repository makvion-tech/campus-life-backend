const env = require('./config/environment');
const app = require('./app');

app.listen(env.port, (error) => {
  if (error) {
    console.error('Server failed to start:', error.message);
    process.exit(1);
  }
  console.log(`Campus Life API running on http://localhost:${env.port}/api/v1`);
});
