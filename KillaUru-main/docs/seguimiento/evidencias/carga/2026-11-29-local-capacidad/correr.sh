#!/usr/bin/env bash
# Uso: correr.sh <nucleos> <mem_api_gb> <mem_pg_gb> <shared_buffers_mb> [ESCALONES]
set -u
N=$1; MA=$2; MP=$3; SB=$4; ESC=${5:-}; ES=${6:-}
T="$CLAUDE_JOB_DIR/tmp/cap"; R="$T/n$N"; mkdir -p "$R"
D="/c/Users/Intel/Downloads/LAB DE ARQUITECTURA DE SOFTWARE/KillaUru/KillaUru-main/backend/deploy"
CS=$([ "$N" = 1 ] && echo "1" || echo "1-$N")
EC=$((SB * 3))
cat > "$R/override.yml" <<YML
services:
  postgres:
    command: postgres -c shared_buffers=${SB}MB -c effective_cache_size=${EC}MB
    cpuset: "$CS"
    cpus: "$N.0"
    mem_limit: ${MP}g
  api:
    cpuset: "$CS"
    cpus: "$N.0"
    mem_limit: ${MA}g
YML
P=killauru-cap$N
cd "$D"
docker compose -p $P --env-file .env.local -f docker-compose.local.yml -f "$(cygpath -w "$R/override.yml")" up -d > "$R/up.txt" 2>&1
for i in $(seq 1 90); do curl -sf -o /dev/null http://localhost:18080/api/v1/anomalies && break; sleep 2; done
PG=$P-postgres-1; API=$P-api-1
echo "api ve: $(docker exec $API sh -c 'nproc' 2>/dev/null) cpus" > "$R/info.txt"
# Monitor: cada 10 s, cola pendiente, retraso de la más vieja, total recibido, CPU y RAM
( echo "t,pendientes,retraso_s,recibidos,cpu_api,mem_api,cpu_pg,mem_pg"
  while [ ! -f "$R/fin" ]; do
    Q=$(docker exec $PG psql -U postgres -d killauru -tAF, -c "select (select count(*) from ingesta.evento_recibido where estado=0), coalesce(round(extract(epoch from now()-(select min(recibido_utc) from ingesta.evento_recibido where estado=0)))::int,0), (select n_tup_ins from pg_stat_user_tables where relname='evento_recibido')" 2>/dev/null)
    S=$(docker stats --no-stream --format '{{.Name}},{{.CPUPerc}},{{.MemUsage}}' $API $PG | sed 's/ \/ [^,]*//g; s/%//g' | sort | cut -d, -f2,3 | paste -sd, -)
    echo "$(date +%s),$Q,$S"; sleep 10
  done ) > "$R/monitor.csv" &
MON=$!
cd "$D/../tests/carga"
X=""; [ -n "$ESC" ] && X="-e ESCALONES=$ESC"; [ -n "$ES" ] && X="$X -e ESCALON_S=$ES"
"/c/Program Files/k6/k6" run -q $X -e SALIDA="$(cygpath -w "$R")" capacidad.k6.js > "$R/k6.txt" 2>&1
echo "k6 salio: $?" >> "$R/info.txt"
sleep ${PAUSA_FIN:-120}   # ver si la cola se vacía después
touch "$R/fin"; wait $MON
cd "$D"; docker compose -p $P --env-file .env.local -f docker-compose.local.yml -f "$(cygpath -w "$R/override.yml")" stop > /dev/null 2>&1
echo listo >> "$R/info.txt"
