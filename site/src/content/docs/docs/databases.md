---
title: Databases
description: SQLite, PostgreSQL, MySQL, MongoDB and Redis, in any mix.
---

Pick any mix with `--db`. The installer compiles in only the drivers you chose, writes `.env.example`, and makes a `compose.yaml` for the servers.

| Pick | What it does | `.env` |
| --- | --- | --- |
| `sqlite` | Pure Go driver, no server | `DATABASE_URL=sqlite:storage/database.sqlite` |
| `postgres` | PostgreSQL driver | `DATABASE_URL=postgres://laravel:secret@127.0.0.1:5432/laravel?sslmode=disable` |
| `mysql` | MySQL and MariaDB driver (`mariadb://` for MariaDB) | `DATABASE_URL=mysql://laravel:secret@127.0.0.1:3306/laravel` |
| `redis` | Sessions, cache and queues on Redis | `REDIS_URL`, `SESSION_DRIVER=redis`, `CACHE_STORE=redis`, `QUEUE_CONNECTION=redis` |
| `mongo` | MongoDB client next to SQL | `MONGO_URL`, `MONGO_DATABASE` |

## Local servers

```bash
docker compose up -d
go run . migrate --seed
```

`migrate` offers to create a missing database on PostgreSQL and MySQL. Tests create `laravel_test_1`, `laravel_test_2` and more, so the test user must be allowed to create databases. On MySQL, run tests as root: `DATABASE_URL=mysql://root:secret@127.0.0.1:3306/laravel go test ./...`.

## MongoDB

Users, sessions and migrations stay in SQL. MongoDB is for data that fits documents. The client connects on first use:

```go
posts := services.From(r).Mongo.Collection("posts")
cursor, err := posts.Find(r, bson.D{})
```

Leave `MONGO_URL` empty to switch it off. `services/mongodb` wraps the official `go.mongodb.org/mongo-driver/v2`.

## Switch later

Each SQL driver is one import and one line in `Drivers` in `bootstrap/app.go`. Add one, set `DATABASE_URL`, and run `go mod tidy` and `go run . migrate --seed`. The data does not move between databases.
