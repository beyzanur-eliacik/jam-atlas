import {
  POLICY_ACTIONS,
  type ROLE_CODES,
  type ActorContext,
  type PolicyAction,
  type PolicyResource,
} from '@jam-atlas/shared';
import { describe, expect, it } from 'vitest';
import { can } from '../../src/policies/policy.service.js';

const EVENT_A = '11111111-1111-1111-1111-111111111111';
const EVENT_B = '22222222-2222-2222-2222-222222222222';
const SELF_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const OTHER_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

function actionResource(action: PolicyAction): PolicyResource {
  return action.split(':')[0] as PolicyResource;
}

function makeActor(
  roleCode: (typeof ROLE_CODES)[number],
  eventId: string | null,
  status: 'active' | 'inactive' = 'active',
): ActorContext {
  return {
    userId: SELF_ID,
    email: `${roleCode}@jamatlas.local`,
    status,
    mustChangePassword: false,
    roles: [{ roleCode, eventId }],
  };
}

describe('policy matrisi (her rol x eylem x kapsam)', () => {
  it('ziyaretci (actor=null) ve pasif kullanici icin tum eylemleri reddeder', () => {
    const inactiveAdmin = makeActor('system_admin', null, 'inactive');
    for (const action of POLICY_ACTIONS) {
      const resource = actionResource(action);
      expect(can(null, action, resource, EVENT_A, { ownerUserId: SELF_ID })).toBe(false);
      expect(can(inactiveAdmin, action, resource, EVENT_A, { ownerUserId: SELF_ID })).toBe(false);
    }
  });

  it('system_admin global kapsamda tum eylemlere yetkilidir', () => {
    const admin = makeActor('system_admin', null);
    for (const action of POLICY_ACTIONS) {
      const resource = actionResource(action);
      expect(can(admin, action, resource, null, { ownerUserId: OTHER_ID })).toBe(true);
      expect(can(admin, action, resource, EVENT_A, { ownerUserId: OTHER_ID })).toBe(true);
    }
  });

  it('organizer yalnizca yetkili oldugu etkinligi yonetebilir ve system_admin atayamaz', () => {
    const orgA = makeActor('organizer', EVENT_A);

    expect(can(orgA, 'event:manage', 'event', EVENT_A)).toBe(true);
    expect(can(orgA, 'event:manage', 'event', EVENT_B)).toBe(false);
    expect(
      can(orgA, 'role_assignment:assign', 'role_assignment', EVENT_A, { targetRoleCode: 'jury' }),
    ).toBe(true);
    expect(
      can(orgA, 'role_assignment:assign', 'role_assignment', EVENT_A, {
        targetRoleCode: 'system_admin',
      }),
    ).toBe(false);
    expect(
      can(orgA, 'role_assignment:assign', 'role_assignment', EVENT_B, { targetRoleCode: 'jury' }),
    ).toBe(false);
    expect(can(orgA, 'user:set_status', 'user', EVENT_A)).toBe(false);
    expect(can(orgA, 'audit_log:list', 'audit_log', EVENT_A)).toBe(true);
    expect(can(orgA, 'audit_log:list', 'audit_log', EVENT_B)).toBe(false);
  });

  it('etkinlik rolleri (instructor, assistant_instructor, jury, participant) yalnizca kendi kaynaklarini ve atandigi etkinligi okur', () => {
    for (const role of ['instructor', 'assistant_instructor', 'jury', 'participant'] as const) {
      const actor = makeActor(role, EVENT_A);
      expect(can(actor, 'event:read', 'event', EVENT_A)).toBe(true);
      expect(can(actor, 'event:read', 'event', EVENT_B)).toBe(false);
      expect(can(actor, 'event:manage', 'event', EVENT_A)).toBe(false);
      expect(can(actor, 'user:read', 'user', null, { ownerUserId: SELF_ID })).toBe(true);
      expect(can(actor, 'user:read', 'user', null, { ownerUserId: OTHER_ID })).toBe(false);
      expect(can(actor, 'session:revoke', 'session', null, { ownerUserId: SELF_ID })).toBe(true);
      expect(can(actor, 'session:revoke', 'session', null, { ownerUserId: OTHER_ID })).toBe(false);
      expect(can(actor, 'role_assignment:assign', 'role_assignment', EVENT_A)).toBe(false);
      expect(can(actor, 'audit_log:list', 'audit_log', EVENT_A)).toBe(false);
    }
  });

  it('applicant yalnizca kendi profili ve oturumlari uzerinde yetkilidir', () => {
    const applicant = makeActor('applicant', null);
    expect(can(applicant, 'user:read', 'user', null, { ownerUserId: SELF_ID })).toBe(true);
    expect(can(applicant, 'user:update', 'user', null, { ownerUserId: SELF_ID })).toBe(true);
    expect(can(applicant, 'user:read', 'user', null, { ownerUserId: OTHER_ID })).toBe(false);
    expect(can(applicant, 'event:read', 'event', EVENT_A)).toBe(false);
    expect(can(applicant, 'role_assignment:list', 'role_assignment', EVENT_A)).toBe(false);
  });

  it('taninmayan ozel rol kodlari varsayilan DENY ile reddedilir', () => {
    const customActor: ActorContext = {
      userId: SELF_ID,
      email: 'custom@jamatlas.local',
      status: 'active',
      mustChangePassword: false,
      roles: [{ roleCode: 'guest_mentor', eventId: EVENT_A }],
    };
    expect(can(customActor, 'event:read', 'event', EVENT_A)).toBe(false);
  });
});
