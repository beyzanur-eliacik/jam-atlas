-- Gelistirme ve test veritabanlarini ayri tutar (CLAUDE.md / Madde 21)
SELECT 'CREATE DATABASE jam_atlas_test OWNER jam_atlas'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'jam_atlas_test')\gexec
