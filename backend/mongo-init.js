// Runs once, on a new database: a login for the API that can use the shop's data and nothing else.
db.getSiblingDB('saree').createUser({
  user: 'saree_api',
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: 'saree' }],
});
