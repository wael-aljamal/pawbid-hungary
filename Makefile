.PHONY: dev test migrate seed backup restore docker-build

dev:
	docker compose up --build

test:
	node tests/validate.mjs
	npm --prefix server test

migrate:
	docker compose run --rm api npm run migrate

seed:
	docker compose run --rm api npm run seed

backup:
	./scripts/backup.sh

restore:
	./scripts/restore.sh $(FILE)

docker-build:
	docker compose build
