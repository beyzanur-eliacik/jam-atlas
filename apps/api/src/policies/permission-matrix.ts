import type { BuiltinRoleCode, PolicyAction, PolicyResource } from '@jam-atlas/shared';

export type PermissionScope = 'global' | 'event' | 'own';

export interface PermissionRule {
  action: PolicyAction;
  resource: PolicyResource;
  scope: PermissionScope;
  description: string;
}

/**
 * Acik yetki matrisi (varsayilan DENY).
 * Bu veri yapisi docs/permission-matrix.md belgesiyle birebir eslesir.
 */
export const PERMISSION_MATRIX: Record<BuiltinRoleCode, readonly PermissionRule[]> = {
  system_admin: [
    {
      action: 'user:read',
      resource: 'user',
      scope: 'global',
      description: 'Tum kullanicilari okuma',
    },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'global',
      description: 'Tum profilleri guncelleme',
    },
    {
      action: 'user:set_status',
      resource: 'user',
      scope: 'global',
      description: 'Hesap etkinlestirme/pasiflestirme',
    },
    {
      action: 'user:list',
      resource: 'user',
      scope: 'global',
      description: 'Kullanici dizinini listeleme',
    },
    {
      action: 'user:create_temp',
      resource: 'user',
      scope: 'global',
      description: 'Gecici sifreyle hesap acma',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'global',
      description: 'Oturumlari listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'global',
      description: 'Oturum iptal etme',
    },
    {
      action: 'role_assignment:list',
      resource: 'role_assignment',
      scope: 'global',
      description: 'Rol atamalarini listeleme',
    },
    {
      action: 'role_assignment:assign',
      resource: 'role_assignment',
      scope: 'global',
      description: 'Global ve etkinlik rolu atama',
    },
    {
      action: 'role_assignment:revoke',
      resource: 'role_assignment',
      scope: 'global',
      description: 'Global ve etkinlik rolu kaldirma',
    },
    {
      action: 'audit_log:list',
      resource: 'audit_log',
      scope: 'global',
      description: 'Denetim loglarini goruntuleme',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'global',
      description: 'Tum etkinlikleri okuma',
    },
    {
      action: 'event:manage',
      resource: 'event',
      scope: 'global',
      description: 'Tum etkinlikleri yonetme',
    },
  ],
  organizer: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'user:list',
      resource: 'user',
      scope: 'event',
      description: 'Yetkili etkinlikte rol atamak icin kullanici listesi',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
    {
      action: 'role_assignment:list',
      resource: 'role_assignment',
      scope: 'event',
      description: 'Yetkili etkinligin rollerini listeleme',
    },
    {
      action: 'role_assignment:assign',
      resource: 'role_assignment',
      scope: 'event',
      description: 'Yetkili etkinlige etkinlik rolu atama',
    },
    {
      action: 'role_assignment:revoke',
      resource: 'role_assignment',
      scope: 'event',
      description: 'Yetkili etkinlikten etkinlik rolu kaldirma',
    },
    {
      action: 'audit_log:list',
      resource: 'audit_log',
      scope: 'event',
      description: 'Yetkili etkinligin denetim loglarini okuma',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'event',
      description: 'Yetkili etkinligi okuma',
    },
    {
      action: 'event:manage',
      resource: 'event',
      scope: 'event',
      description: 'Yetkili etkinligi yonetme',
    },
  ],
  instructor: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'event',
      description: 'Atandigi etkinligi okuma',
    },
  ],
  assistant_instructor: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'event',
      description: 'Atandigi etkinligi okuma',
    },
  ],
  jury: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'event',
      description: 'Atandigi etkinligi okuma',
    },
  ],
  participant: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
    {
      action: 'event:read',
      resource: 'event',
      scope: 'event',
      description: 'Katildigi etkinligi okuma',
    },
  ],
  applicant: [
    { action: 'user:read', resource: 'user', scope: 'own', description: 'Kendi profilini okuma' },
    {
      action: 'user:update',
      resource: 'user',
      scope: 'own',
      description: 'Kendi profilini guncelleme',
    },
    {
      action: 'session:list',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini listeleme',
    },
    {
      action: 'session:revoke',
      resource: 'session',
      scope: 'own',
      description: 'Kendi oturumlarini iptal etme',
    },
  ],
};
