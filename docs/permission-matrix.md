# Yetki Matrisi

> Güncelleme: Faz 2. `apps/api/src/policies/permission-matrix.ts` ve `policy.service.ts` ile birebir eşleşir. Varsayılan karar **DENY (Reddet)** dir.

## Roller (PDF Madde 01)

`system_admin`, `organizer`, `instructor`, `assistant_instructor`, `jury`, `participant`, `applicant`, `visitor` (oturumsuz).

## Eylem × Rol Matrisi

| Eylem                                      | Kaynak            | `system_admin` |         `organizer`          | `instructor` / `assistant_instructor` / `jury` / `participant` |        `applicant`        |         `visitor`         |
| :----------------------------------------- | :---------------- | :------------: | :--------------------------: | :------------------------------------------------------------: | :-----------------------: | :-----------------------: |
| `user:read`, `user:update`                 | `user`            |     Global     |             Own              |                              Own                               |            Own            |            ❌             |
| `user:set_status`, `user:create_temp`      | `user`            |     Global     |              ❌              |                               ❌                               |            ❌             |            ❌             |
| `user:list`                                | `user`            |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `session:list`, `session:revoke`           | `session`         |     Global     |             Own              |                              Own                               |            Own            |            ❌             |
| `role_assignment:*`                        | `role_assignment` |     Global     | Event (`system_admin` hariç) |                               ❌                               |            ❌             |            ❌             |
| `audit_log:list`                           | `audit_log`       |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `event:read`                               | `event`           |     Global     |            Event             |                             Event                              | ❌ _(public vitrin açık)_ | ❌ _(public vitrin açık)_ |
| `event:create`                             | `event`           |     Global     |              ❌              |                               ❌                               |            ❌             |            ❌             |
| `event:manage`, `event:clone`              | `event`           |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `theme:manage`                             | `theme`           |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `announcement:manage`                      | `announcement`    |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `email_template:manage`                    | `email_template`  |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `file:upload_public`                       | `file`            |     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `notification:read`, `notification:update` | `notification`    |     Global     |             Own              |                              Own                               |            Own            |            ❌             |
