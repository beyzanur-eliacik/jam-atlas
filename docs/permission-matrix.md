# Yetki Matrisi

> Güncelleme: Faz 1. Bu tablo `apps/api/src/policies/permission-matrix.ts` ve `policy.service.ts` ile birebir eşleşir. Varsayılan karar **DENY (Reddet)** dir.

## Roller (PDF Madde 01)

| Rol Kodu               | Kapsam   | Açıklama                                                                                                     |
| :--------------------- | :------- | :----------------------------------------------------------------------------------------------------------- |
| `system_admin`         | `global` | Tüm platform, kullanıcı durumları ve etkinlikler üzerinde tam yetki                                          |
| `organizer`            | `event`  | Yalnızca atandığı etkinlikte rol atama/kaldırma, denetim logu ve etkinlik yönetimi (`system_admin` atayamaz) |
| `instructor`           | `event`  | Atandığı etkinliği okuma + kendi profil/oturum yönetimi                                                      |
| `assistant_instructor` | `event`  | Atandığı etkinliği okuma + kendi profil/oturum yönetimi                                                      |
| `jury`                 | `event`  | Atandığı etkinliği okuma + kendi profil/oturum yönetimi                                                      |
| `participant`          | `event`  | Katıldığı etkinliği okuma + kendi profil/oturum yönetimi                                                     |
| `applicant`            | `global` | Yalnızca kendi profil ve oturum yönetimi                                                                     |
| `visitor` (oturumsuz)  | -        | Tüm korumalı eylemlerde **DENY**                                                                             |

## Eylem × Rol Matrisi

| Eylem                    | Kaynak            | `system_admin` |         `organizer`          | `instructor` / `assistant_instructor` / `jury` / `participant` | `applicant` | `visitor` |
| :----------------------- | :---------------- | :------------: | :--------------------------: | :------------------------------------------------------------: | :---------: | :-------: |
| `user:read`              | `user`            |     Global     |             Own              |                              Own                               |     Own     |    ❌     |
| `user:update`            | `user`            |     Global     |             Own              |                              Own                               |     Own     |    ❌     |
| `user:set_status`        | `user`            |     Global     |              ❌              |                               ❌                               |     ❌      |    ❌     |
| `user:list`              | `user`            |     Global     |            Event             |                               ❌                               |     ❌      |    ❌     |
| `user:create_temp`       | `user`            |     Global     |              ❌              |                               ❌                               |     ❌      |    ❌     |
| `session:list`           | `session`         |     Global     |             Own              |                              Own                               |     Own     |    ❌     |
| `session:revoke`         | `session`         |     Global     |             Own              |                              Own                               |     Own     |    ❌     |
| `role_assignment:list`   | `role_assignment` |     Global     |            Event             |                               ❌                               |     ❌      |    ❌     |
| `role_assignment:assign` | `role_assignment` |     Global     | Event (`system_admin` hariç) |                               ❌                               |     ❌      |    ❌     |
| `role_assignment:revoke` | `role_assignment` |     Global     | Event (`system_admin` hariç) |                               ❌                               |     ❌      |    ❌     |
| `audit_log:list`         | `audit_log`       |     Global     |            Event             |                               ❌                               |     ❌      |    ❌     |
| `event:read`             | `event`           |     Global     |            Event             |                             Event                              |     ❌      |    ❌     |
| `event:manage`           | `event`           |     Global     |            Event             |                               ❌                               |     ❌      |    ❌     |
