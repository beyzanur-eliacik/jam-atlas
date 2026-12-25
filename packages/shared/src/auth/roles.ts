export const ROLE_CODES = [
  'system_admin',
  'organizer',
  'instructor',
  'assistant_instructor',
  'jury',
  'participant',
  'applicant',
] as const;

export type BuiltinRoleCode = (typeof ROLE_CODES)[number];

/**
 * Rol listesi veritabaninda genisletilebilir oldugu icin calisma aninda
 * string olarak da tasinabilir; yerlesik roller `ROLE_CODES` icindedir.
 */
export type RoleCode = BuiltinRoleCode | (string & {});

export type RoleScope = 'global' | 'event';

export const POLICY_RESOURCES = [
  'user',
  'session',
  'role_assignment',
  'audit_log',
  'event',
  'theme',
  'announcement',
  'notification',
  'email_template',
  'file',
  'application',
  'selection_config',
  'application_review',
] as const;

export type PolicyResource = (typeof POLICY_RESOURCES)[number];

export const POLICY_ACTIONS = [
  'user:read',
  'user:update',
  'user:set_status',
  'user:list',
  'user:create_temp',
  'session:list',
  'session:revoke',
  'role_assignment:list',
  'role_assignment:assign',
  'role_assignment:revoke',
  'audit_log:list',
  'event:read',
  'event:create',
  'event:manage',
  'event:clone',
  'theme:manage',
  'announcement:manage',
  'notification:read',
  'notification:update',
  'email_template:manage',
  'file:upload_public',
  'application:list',
  'application:read',
  'application:manage',
  'application:download_transcript',
  'application:respond_own',
  'selection_config:manage',
  'application_review:write',
  'application_review:read_own',
] as const;

export type PolicyAction = (typeof POLICY_ACTIONS)[number];

export interface ActorRoleAssignment {
  roleCode: RoleCode;
  eventId: string | null;
}

export interface ActorContext {
  userId: string;
  email: string;
  status: 'active' | 'inactive';
  mustChangePassword: boolean;
  roles: ActorRoleAssignment[];
}

export interface PolicyResourceContext {
  ownerUserId?: string;
  targetRoleCode?: RoleCode;
}
