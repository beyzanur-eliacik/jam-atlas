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
      action: 'event:create',
      resource: 'event',
      scope: 'global',
      description: 'Yeni etkinlik olusturma',
    },
    {
      action: 'event:manage',
      resource: 'event',
      scope: 'global',
      description: 'Tum etkinlikleri yonetme',
    },
    {
      action: 'event:clone',
      resource: 'event',
      scope: 'global',
      description: 'Onceki etkinlik ayarlarini kopyalama',
    },
    {
      action: 'theme:manage',
      resource: 'theme',
      scope: 'global',
      description: 'Tum etkinlik temalarini yonetme',
    },
    {
      action: 'announcement:manage',
      resource: 'announcement',
      scope: 'global',
      description: 'Tum etkinlik duyurularini yonetme',
    },
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'global',
      description: 'Bildirimleri okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'global',
      description: 'Bildirimleri okundu isaretleme',
    },
    {
      action: 'email_template:manage',
      resource: 'email_template',
      scope: 'global',
      description: 'Global ve etkinlik e-posta sablonlarini yonetme',
    },
    {
      action: 'file:upload_public',
      resource: 'file',
      scope: 'global',
      description: 'Genel tema gorseli yukleme',
    },
    {
      action: 'application:list',
      resource: 'application',
      scope: 'global',
      description: 'Tum basvurulari listeleme',
    },
    {
      action: 'application:read',
      resource: 'application',
      scope: 'global',
      description: 'Tum basvurulari okuma',
    },
    {
      action: 'application:manage',
      resource: 'application',
      scope: 'global',
      description: 'Aday secim, kabul, yedek ve ret islemleri',
    },
    {
      action: 'application:download_transcript',
      resource: 'application',
      scope: 'global',
      description: 'Transkript icin kisa omurlu imzali URL uretme',
    },
    {
      action: 'application:respond_own',
      resource: 'application',
      scope: 'global',
      description: 'Kendi kabul/yedek davetini yanitlama',
    },
    {
      action: 'selection_config:manage',
      resource: 'selection_config',
      scope: 'global',
      description: 'Basvuru formu ve secim kriterlerini yonetme',
    },
    {
      action: 'application_review:write',
      resource: 'application_review',
      scope: 'global',
      description: 'Kendi degerlendirme puan/notunu kaydetme',
    },
    {
      action: 'application_review:read_own',
      resource: 'application_review',
      scope: 'global',
      description: 'Yalnizca kendi degerlendirme puan/notunu okuma',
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
    {
      action: 'event:clone',
      resource: 'event',
      scope: 'event',
      description: 'Yetkili etkinligi yeni taslaga kopyalama',
    },
    {
      action: 'theme:manage',
      resource: 'theme',
      scope: 'event',
      description: 'Yetkili etkinlik temasini yonetme',
    },
    {
      action: 'announcement:manage',
      resource: 'announcement',
      scope: 'event',
      description: 'Yetkili etkinlik duyurularini yonetme',
    },
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
    },
    {
      action: 'email_template:manage',
      resource: 'email_template',
      scope: 'event',
      description: 'Yetkili etkinlik e-posta sablonlarini yonetme',
    },
    {
      action: 'file:upload_public',
      resource: 'file',
      scope: 'event',
      description: 'Yetkili etkinlik icin tema gorseli yukleme',
    },
    {
      action: 'application:list',
      resource: 'application',
      scope: 'event',
      description: 'Yetkili etkinlik basvurularini listeleme',
    },
    {
      action: 'application:read',
      resource: 'application',
      scope: 'event',
      description: 'Yetkili etkinlik basvurusunu okuma',
    },
    {
      action: 'application:manage',
      resource: 'application',
      scope: 'event',
      description: 'Yetkili etkinlikte kabul/yedek/ret islemi',
    },
    {
      action: 'application:download_transcript',
      resource: 'application',
      scope: 'event',
      description: 'Yetkili etkinlik transkripti icin imzali URL alma',
    },
    {
      action: 'selection_config:manage',
      resource: 'selection_config',
      scope: 'event',
      description: 'Yetkili etkinlik form ve kriter ayarlarini yonetme',
    },
    {
      action: 'application_review:write',
      resource: 'application_review',
      scope: 'event',
      description: 'Yetkili etkinlikte kendi puan/notunu yazma',
    },
    {
      action: 'application_review:read_own',
      resource: 'application_review',
      scope: 'own',
      description: 'Yalnizca kendi degerlendirme puan/notunu okuma',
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
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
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
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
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
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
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
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
    },
    {
      action: 'application:read',
      resource: 'application',
      scope: 'own',
      description: 'Kendi basvurusunu okuma',
    },
    {
      action: 'application:respond_own',
      resource: 'application',
      scope: 'own',
      description: 'Kendi kabul/yedek davetini onaylama veya reddetme',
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
    {
      action: 'notification:read',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okuma',
    },
    {
      action: 'notification:update',
      resource: 'notification',
      scope: 'own',
      description: 'Kendi bildirimlerini okundu isaretleme',
    },
    {
      action: 'application:read',
      resource: 'application',
      scope: 'own',
      description: 'Kendi basvurusunu okuma',
    },
    {
      action: 'application:respond_own',
      resource: 'application',
      scope: 'own',
      description: 'Kendi kabul/yedek davetini onaylama veya reddetme',
    },
  ],
};
