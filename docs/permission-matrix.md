# Yetki Matrisi

> Güncelleme: Faz 3. `apps/api/src/policies/permission-matrix.ts` ve `policy.service.ts` ile birebir eşleşir. Varsayılan karar **DENY (Reddet)** dir.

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
| `application:list`, `application:manage`, `application:download_transcript` | `application` | Global | Event | ❌ | ❌ | ❌ |
| `application:read`                         | `application`     |     Global     |            Event             |                  ❌ (`participant`: Own)                       |            Own            |            ❌             |
| `application:respond_own`                  | `application`     |     Global     |              ❌              |                  ❌ (`participant`: Own)                       |            Own            |            ❌             |
| `selection_config:manage`                  | `selection_config`|     Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `application_review:write`                 | `application_review`|   Global     |            Event             |                               ❌                               |            ❌             |            ❌             |
| `application_review:read_own`              | `application_review`|   Global     |             Own              |                               ❌                               |            ❌             |            ❌             |
