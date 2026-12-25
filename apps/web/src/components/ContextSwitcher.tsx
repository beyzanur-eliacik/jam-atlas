import { useAuth } from '../context/AuthContext';

const ROLE_LABELS: Record<string, string> = {
  system_admin: 'Sistem Yöneticisi',
  organizer: 'Organizatör',
  instructor: 'Eğitmen',
  assistant_instructor: 'Yardımcı Eğitmen',
  jury: 'Jüri',
  participant: 'Katılımcı',
  applicant: 'Başvuru Sahibi',
};

export function ContextSwitcher() {
  const { user, activeContext, setActiveContext } = useAuth();

  if (!user || user.roleAssignments.length === 0) {
    return null;
  }

  const currentKey = `${activeContext.roleCode ?? ''}::${activeContext.eventId ?? 'global'}`;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <label htmlFor="context-switcher" style={{ fontSize: '0.85rem', fontWeight: 600 }}>
        Bağlam:
      </label>
      <select
        id="context-switcher"
        className="select"
        style={{ width: 'auto', minWidth: '210px', padding: '0.35rem 0.6rem' }}
        value={currentKey}
        onChange={(e) => {
          const [roleCode, eventRaw] = e.target.value.split('::');
          setActiveContext({
            roleCode: roleCode || null,
            eventId: eventRaw === 'global' ? null : (eventRaw ?? null),
          });
        }}
      >
        {user.roleAssignments.map((r) => {
          const key = `${r.roleCode}::${r.eventId ?? 'global'}`;
          const roleText = ROLE_LABELS[r.roleCode] ?? r.roleCode;
          const scopeText = r.event ? r.event.title : 'Genel Platform';
          return (
            <option key={r.id} value={key}>
              {roleText} — {scopeText}
            </option>
          );
        })}
      </select>
    </div>
  );
}
