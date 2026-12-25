import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { StatusBanner } from '../components/StatusBanner';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiClientError } from '../lib/api-client';

interface EventItem {
  id: string;
  slug: string;
  title: string;
  status: string;
}

interface RoleDef {
  code: string;
  label: string;
  scope: 'global' | 'event';
}

interface UserDirectoryRow {
  id: string;
  email: string;
  fullName: string;
  status: 'active' | 'inactive';
  mustChangePassword: boolean;
}

interface RoleAssignmentRow {
  id: string;
  userId: string;
  roleCode: string;
  eventId: string | null;
  user: { id: string; email: string; fullName: string; status: string };
}

interface AuditLogRow {
  id: string;
  action: string;
  resourceType: string;
  outcome: string;
  createdAt: string;
  actor: { email: string; fullName: string } | null;
}

export function AdminRolesPage() {
  const { user, activeContext } = useAuth();
  const isSystemAdmin =
    user?.roleAssignments.some((r) => r.roleCode === 'system_admin' && r.eventId === null) ?? false;

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(activeContext.eventId ?? '');
  const [roleDefs, setRoleDefs] = useState<RoleDef[]>([]);
  const [users, setUsers] = useState<UserDirectoryRow[]>([]);
  const [assignments, setAssignments] = useState<RoleAssignmentRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const [targetUserId, setTargetUserId] = useState('');
  const [targetRoleCode, setTargetRoleCode] = useState('organizer');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    const res = await apiRequest<{ events: EventItem[] }>('/api/roles/events');
    setEvents(res.events);
    if (!selectedEventId && res.events[0]) {
      setSelectedEventId(res.events[0].id);
    }
  }, [selectedEventId]);

  const loadEventData = useCallback(
    async (eventId: string) => {
      if (!eventId) return;
      setLoading(true);
      setError(null);
      try {
        const [defsRes, usersRes, assignRes, logsRes] = await Promise.all([
          apiRequest<{ roles: RoleDef[] }>(`/api/roles/definitions?eventId=${eventId}`),
          apiRequest<{ users: UserDirectoryRow[] }>(`/api/users?eventId=${eventId}`),
          apiRequest<{ assignments: RoleAssignmentRow[] }>(
            `/api/roles/events/${eventId}/assignments`,
          ),
          apiRequest<{ logs: AuditLogRow[] }>(`/api/audit-logs?eventId=${eventId}&limit=20`),
        ]);
        setRoleDefs(defsRes.roles.filter((r) => (isSystemAdmin ? true : r.scope === 'event')));
        setUsers(usersRes.users);
        if (!targetUserId && usersRes.users[0]) {
          setTargetUserId(usersRes.users[0].id);
        }
        setAssignments(assignRes.assignments);
        setAuditLogs(logsRes.logs);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Veriler yüklenemedi.');
      } finally {
        setLoading(false);
      }
    },
    [isSystemAdmin, targetUserId],
  );

  useEffect(() => {
    void loadEvents().catch((err) => {
      setError(err instanceof ApiClientError ? err.message : 'Etkinlikler yüklenemedi.');
      setLoading(false);
    });
  }, [loadEvents]);

  useEffect(() => {
    if (selectedEventId) {
      void loadEventData(selectedEventId);
    } else {
      setLoading(false);
    }
  }, [selectedEventId, loadEventData]);

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !targetUserId) return;
    setError(null);
    setSuccess(null);

    try {
      await apiRequest(`/api/roles/events/${selectedEventId}/assignments`, {
        method: 'POST',
        body: { userId: targetUserId, roleCode: targetRoleCode, eventId: selectedEventId },
      });
      setSuccess('Rol ataması eklendi.');
      await loadEventData(selectedEventId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Rol atanamadı.');
    }
  };

  const handleRevoke = async (assignmentId: string) => {
    setError(null);
    setSuccess(null);
    try {
      await apiRequest(`/api/roles/assignments/${assignmentId}`, { method: 'DELETE' });
      setSuccess('Rol ataması kaldırıldı.');
      await loadEventData(selectedEventId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Rol kaldırılamadı.');
    }
  };

  const handleToggleUserStatus = async (row: UserDirectoryRow) => {
    setError(null);
    setSuccess(null);
    const nextStatus = row.status === 'active' ? 'inactive' : 'active';
    try {
      await apiRequest(`/api/users/${row.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setSuccess(
        `${row.fullName} hesabı ${nextStatus === 'active' ? 'etkinleştirildi' : 'pasifleştirildi'}.`,
      );
      await loadEventData(selectedEventId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Hesap durumu güncellenemedi.');
    }
  };

  return (
    <main>
      {error && <StatusBanner kind="error" message={error} />}
      {success && <StatusBanner kind="success" message={success} />}

      <section className="card">
        <span className="badge">Etkinlik Bazlı Yetki Yönetimi</span>
        <h1 style={{ marginTop: '0.75rem' }}>Rol Atamaları ve Hesap Yönetimi</h1>

        <div className="field" style={{ maxWidth: '380px', marginBottom: '1rem' }}>
          <label htmlFor="admin-event-select">Etkinlik Seçimi</label>
          <select
            id="admin-event-select"
            className="select"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
          >
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.title} ({evt.status})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p role="status">Yetki verileri yükleniyor...</p>
        ) : (
          <div className="grid-2">
            <div>
              <h2>Etkinliğe Rol Ata</h2>
              <form className="form-stack" onSubmit={(e) => void handleAssign(e)}>
                <div className="field">
                  <label htmlFor="assign-user">Kullanıcı</label>
                  <select
                    id="assign-user"
                    className="select"
                    value={targetUserId}
                    onChange={(e) => setTargetUserId(e.target.value)}
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="assign-role">Rol</label>
                  <select
                    id="assign-role"
                    className="select"
                    value={targetRoleCode}
                    onChange={(e) => setTargetRoleCode(e.target.value)}
                  >
                    {roleDefs
                      .filter((r) => r.scope === 'event')
                      .map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label} ({r.code})
                        </option>
                      ))}
                  </select>
                </div>

                <button type="submit" className="btn btn-primary">
                  Rolü Ata
                </button>
              </form>
            </div>

            <div>
              <h2>Bu Etkinlikteki Atamalar</h2>
              {assignments.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>Bu etkinlikte rol ataması yok.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Kullanıcı</th>
                        <th>Rol</th>
                        <th>İşlem</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((a) => (
                        <tr key={a.id}>
                          <td>{a.user.fullName}</td>
                          <td className="mono">{a.roleCode}</td>
                          <td>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => void handleRevoke(a.id)}
                            >
                              Kaldır
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {isSystemAdmin && (
        <section className="card">
          <h2>Kullanıcı Hesap Durumları</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ad Soyad</th>
                  <th>E-posta</th>
                  <th>Durum</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.fullName}</td>
                    <td className="mono">{u.email}</td>
                    <td>
                      <span className="badge">{u.status}</span>
                    </td>
                    <td>
                      {u.id !== user?.id && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => void handleToggleUserStatus(u)}
                        >
                          {u.status === 'active' ? 'Pasifleştir' : 'Etkinleştir'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <h2>Son Denetim Kayıtları (Append-Only)</h2>
        {auditLogs.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>Kayıt bulunamadı.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Zaman</th>
                  <th>Aktör</th>
                  <th>Eylem</th>
                  <th>Sonuç</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.createdAt).toLocaleString('tr-TR')}</td>
                    <td>{log.actor?.email ?? 'Sistem/Anonim'}</td>
                    <td className="mono">{log.action}</td>
                    <td>
                      <span className="badge">{log.outcome}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
