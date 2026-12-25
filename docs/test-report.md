# Test Raporu

> Durum: Faz 0 kurulumu. Test kapsamı ve sonuçları her faz sonunda güncellenecektir.

## Test Katmanları

- **Birim Testleri (`Vitest`):** İş kuralları, Zod şemaları, `AppError`, parola/token ve `policy` matrisi.
- **Entegrasyon Testleri (`Vitest`):** İzole `jam_atlas_test` veritabanı üzerinde API uçları, transaction/eş zamanlılık, DB trigger/kısıtları ve `pg-boss` worker işleri.
- **Uçtan Uca & Güvenlik/Kabul Testleri (İlerleyen Fazlar):** PDF Bölüm 26 kapsamındaki 24 kritik kabul senaryosu.
