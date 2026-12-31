FROM postgres:16-alpine

ENV POSTGRES_DB=edupay_db

# The official image runs these scripts once when initializing an empty PGDATA.
COPY db/schema.sql /docker-entrypoint-initdb.d/001-schema.sql
