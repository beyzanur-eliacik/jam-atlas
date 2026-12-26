import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api-client';

interface CreativeInputItem {
  id: string;
  ideaTitle: string;
  pitch: string;
  preferredRole: string;
  skills: string[];
  availability?: string | null;
  user?: { id: string; email: string };
}

export function CreativeInputPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [items, setItems] = useState<CreativeInputItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    apiRequest<CreativeInputItem[]>(`/api/events/${eventId}/creative-inputs`)
      .then((data) => setItems(data ?? []))
      .catch(() => setError('Yaratıcı girdiler yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) return <div className="p-6">Yükleniyor...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Keşif Öncesi Yaratıcı Girdiler</h1>
      {items.length === 0 ? (
        <p className="text-gray-500">Henüz yaratıcı girdi eklenmemiş.</p>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border p-4 bg-[#F4EFE6] text-[#1F2A33] shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{item.ideaTitle}</h2>
                <span className="text-xs px-2 py-1 rounded bg-[#1D5C7A]/10 text-[#1D5C7A]">
                  {item.preferredRole}
                </span>
              </div>
              <p className="text-sm text-gray-700">{item.pitch}</p>
              <div className="flex flex-wrap gap-2">
                {item.skills.map((skill) => (
                  <span key={skill} className="text-xs px-2 py-0.5 rounded bg-gray-100">
                    {skill}
                  </span>
                ))}
              </div>
              {item.user?.email && (
                <div className="text-xs text-gray-500">Katılımcı: {item.user.email}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
