# Yetki Matrisi

> Durum: İskelet (Faz 0). Faz 1'de `can(actor, action, resource, eventId)` policy tablosu ile birebir eşleşecek şekilde doldurulacaktır.

## Roller (PDF Madde 01)

- `system_admin` (Global / Sistem Yöneticisi)
- `organizer` (Etkinlik Bazlı Organizatör)
- `instructor` (Etkinlik Bazlı Eğitmen)
- `assistant_instructor` (Etkinlik Bazlı Yardımcı Eğitmen)
- `jury` (Etkinlik Bazlı Jüri)
- `participant` (Etkinlik Bazlı Katılımcı)
- `applicant` (Başvuru Sahibi)
- `visitor` (Oturumsuz Ziyaretçi)

Varsayılan kural: **DENY (Reddet)**.
