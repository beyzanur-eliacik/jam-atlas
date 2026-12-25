# ER Diyagramı

> Durum: İskelet (Faz 0). Faz 1 ve sonraki fazlarda tablolar ve ilişkiler Mermaid `erDiagram` olarak eklenecektir.

## Tasarım İlkeleri

- Tüm kritik iş kuralları (`UNIQUE`, `FOREIGN KEY`, `CHECK`, `append-only` trigger) veritabanı seviyesinde korunur.
- Geliştirme (`jam_atlas_dev`), test (`jam_atlas_test`) ve üretim veritabanları ayrıdır.
