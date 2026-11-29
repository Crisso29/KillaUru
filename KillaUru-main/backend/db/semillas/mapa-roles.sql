-- Generado por db/semillas/generar_mapa_roles.py (006/T003). Datos sintéticos sobre la PE-28A real.
-- Grupos del quickstart de 006: dentro, borde (fuera del polígono, celda que lo toca), fuera y no Activa.
INSERT INTO anomalias.anomalia
    (id, tipo, estado, persistencia, severidad_mostrada, posicion, celda, km_via,
     ultima_deteccion_utc, vence_utc, estado_desde_utc, actualizada_utc)
VALUES
('55cdeacf-2c3d-5c79-a5a1-98298f3a51dc', 1, 1, 0, 3, ST_SetSRID(ST_MakePoint(-74.4949966, -13.3351606), 4326)::geography, 1533221101, 268.052, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()), -- dentro
('3dd6289d-c3df-58ce-83a9-c5af4a2e7cfe', 1, 1, 0, 3, ST_SetSRID(ST_MakePoint(-74.4997427, -13.3311439), 4326)::geography, 1533321100, 267.326, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()), -- borde
('f3bf6f9d-fbbe-52fe-9bd7-9916fbcbdd07', 1, 1, 0, 3, ST_SetSRID(ST_MakePoint(-76.1597883, -13.6822487), 4326)::geography, 1526320768, 0.000, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()), -- fuera
('9334f2fa-f4c5-5d04-ac93-fb8c7af5d125', 1, 2, 0, 3, ST_SetSRID(ST_MakePoint(-74.4926241, -13.3406674), 4326)::geography, 1533121101, 268.717, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()), -- pendienteconfirmacion
('9bd7c626-94b2-5336-af75-0297f4a4c12e', 1, 3, 0, 3, ST_SetSRID(ST_MakePoint(-74.489946, -13.3429118), 4326)::geography, 1533121102, 269.114, now() - interval '1 hour', now() - interval '1 hour', now() - interval '1 hour', now()), -- expirada
('f4044c55-c53b-5a5d-afd5-df50d20a8c85', 1, 4, 0, 3, ST_SetSRID(ST_MakePoint(-74.4848457, -13.3441032), 4326)::geography, 1533121103, 269.694, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()), -- reparada
('eff4bb4b-5333-5bd2-beac-384619dac168', 1, 5, 0, 3, ST_SetSRID(ST_MakePoint(-74.4829883, -13.345613), 4326)::geography, 1533021103, 269.957, now() - interval '1 hour', now() + interval '3 days', now() - interval '1 hour', now()) -- descartada
ON CONFLICT (id) DO NOTHING;
