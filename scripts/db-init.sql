-- One-time local setup (docker-compose runs this). Creates the least-privilege role the app must use.
CREATE ROLE restaurantos_app LOGIN PASSWORD 'change-me' NOSUPERUSER NOBYPASSRLS;
GRANT ALL ON SCHEMA public TO restaurantos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO restaurantos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO restaurantos_app;
