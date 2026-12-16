# Databases

<!-- @lgs-if sqlite | postgres | mysql -->
The SQL drivers this project uses are compiled in. `bootstrap/app.go` lists them in `Drivers`, and Laravel picks one from the scheme of `DATABASE_URL`:

| Database | `DATABASE_URL` |
| --- | --- |
<!-- @lgs-if sqlite -->
| SQLite | `sqlite:storage/database.sqlite` |
<!-- @lgs-end -->
<!-- @lgs-if postgres -->
| PostgreSQL | `postgres://laravel:secret@127.0.0.1:5432/laravel?sslmode=disable` |
<!-- @lgs-end -->
<!-- @lgs-if mysql -->
| MySQL | `mysql://laravel:secret@127.0.0.1:3306/laravel` |
| MariaDB | `mariadb://laravel:secret@127.0.0.1:3306/laravel` |
<!-- @lgs-end -->

Switching between the listed databases is a change in `.env` only. The data does not move with the switch, so run `go run . migrate --seed` after each one.
<!-- @lgs-end -->

## Local servers

`compose.yaml` (made by the installer when you pick a server database) starts every server this project needs with the credentials above:

```bash
docker compose up -d
go run . migrate --seed
```

On PostgreSQL, MySQL and MariaDB, `migrate` offers to create a missing database. Tests make `laravel_test_1`, `laravel_test_2` and more on the same server, so the database user must be allowed to create databases. For MySQL tests, use the root user: `DATABASE_URL=mysql://root:secret@127.0.0.1:3306/laravel go test ./...`.

The path in a `sqlite:` URL is relative to the app folder. For an absolute path, use three slashes: `sqlite:///var/data/app.sqlite`. The app makes `storage/` on start, so a path in `storage/` always works.

## Add or remove a SQL driver

Each driver is one import and one line in `Drivers` in `bootstrap/app.go`:

```go
Drivers: []db.Driver{
    sqlite.Driver,   // go.laravel.com/db/sqlite
    postgres.Driver, // go.laravel.com/db/postgres
    mysql.Driver,    // go.laravel.com/db/mysql, also MariaDB
},
```

Remove the ones you do not use for a smaller binary, then run `go mod tidy`.

## Redis

Redis support is built into Laravel for Go, so it needs no code. Set `REDIS_URL` and point the drivers at it in `.env`:

```env
REDIS_URL=redis://127.0.0.1:6379
SESSION_DRIVER=redis
CACHE_STORE=redis
QUEUE_CONNECTION=redis
```

Set them back to `database` to run without Redis.

<!-- @lgs-if mongo -->
## MongoDB

MongoDB sits next to the SQL database, for data that fits documents better than tables. Users, sessions and migrations stay in SQL. Set `MONGO_URL` and `MONGO_DATABASE` in `.env`; leave `MONGO_URL` empty to switch the client off.

The client connects on first use. Get a collection anywhere you have a request or context:

```go
import "app/services"

// handlers/posts/posts.go
func Index(r *web.Request) *web.Response {
    posts := services.From(r).Mongo.Collection("posts")
    cursor, err := posts.Find(r, bson.D{})
    // ...
}
```

`services/mongodb` wraps the official driver (`go.mongodb.org/mongo-driver/v2`). Its live test runs when `MONGO_URL` is set: `MONGO_URL=mongodb://127.0.0.1:27017 go test ./services/mongodb`.
<!-- @lgs-end -->

## Testing against real servers

`tests/integration` checks the drivers this project uses, not only that they compile:

- SQL: migrations create every table, and a user is created, read, updated and deleted on the database that `DATABASE_URL` names.
- Cache and queue on the `database` driver: put, get, `Remember`, increment, forget and expiry, and a job that waits in the queue until a worker runs it.
<!-- @lgs-if redis -->
- Redis: the same cache and queue checks on Redis. They run only when `REDIS_URL` is set in the shell.
- Sessions in Redis: a login whose session lives in Redis, also only with `REDIS_URL` set. <!-- @lgs ui -->
<!-- @lgs-end -->
<!-- @lgs-if mongo -->
- MongoDB: the app's own Mongo service connects from `MONGO_URL`, and `services/mongodb` creates, reads, updates and deletes a document. They run only when `MONGO_URL` is set in the shell.
<!-- @lgs-end -->

Start the servers and point the tests at them:

```bash
docker compose up -d
export REDIS_URL=redis://127.0.0.1:6379  # @lgs redis
export MONGO_URL=mongodb://127.0.0.1:27017  # @lgs mongo
go test ./...
```

Run the suite once per SQL database you support by changing `DATABASE_URL` for each run.
