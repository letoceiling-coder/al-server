import React, { FormEvent, useEffect, useState } from 'react';

type Assistant = {
  id: string;
  name: string;
  role: string;
  model: string;
  systemPrompt: string;
};

const API_URL = 'https://siteaacess.ru/api/assistants';

export function AdminPage() {
  const [assistants, setAssistants] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [model, setModel] = useState('mistral');
  const [systemPrompt, setSystemPrompt] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setModel('mistral');
    setSystemPrompt('');
  };

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch('https://siteaacess.ru/api/assistants')
      .then((res) => res.json())
      .then((data) => {
        console.log('ASSISTANTS RESPONSE:', data);
        setAssistants(data);
      })
      .catch((e: any) => {
        setError(e?.message || 'Failed to load assistants');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || !model.trim() || !systemPrompt.trim()) {
      setError('Fill all fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const payload = {
        name: name.trim(),
        role: role.trim(),
        model: model.trim(),
        systemPrompt: systemPrompt.trim(),
      };

      const res = editingId
        ? await fetch(`${API_URL}/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

      if (!res.ok) throw new Error(editingId ? 'Failed to update assistant' : 'Failed to create assistant');

      resetForm();
      const listRes = await fetch(API_URL);
      const listData = await listRes.json();
      console.log('ASSISTANTS RESPONSE:', listData);
      setAssistants(listData);
    } catch (e: any) {
      setError(e?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (a: Assistant) => {
    setEditingId(a.id);
    setName(a.name);
    setRole(a.role);
    setModel(a.model);
    setSystemPrompt(a.systemPrompt);
  };

  async function handleDelete(id: string) {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`https://siteaacess.ru/api/assistants/${id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to delete assistant');
      }

      const listRes = await fetch(API_URL);
      if (!listRes.ok) throw new Error('Failed to reload assistants');
      const listData = await listRes.json();
      setAssistants(listData);
      if (editingId === id) resetForm();
    } catch (e: any) {
      setError(e?.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', overflowY: 'auto' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: 24, paddingBottom: 48 }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 16 }}>Admin Panel</h1>
      <p style={{ marginBottom: 16 }}>
        <a href="/" style={{ color: '#2563eb' }}>Back to chat</a>
      </p>

      {error && <div style={{ marginBottom: 16, color: '#b91c1c' }}>{error}</div>}

      <section style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>
          {editingId ? 'Edit assistant' : 'Create assistant'}
        </h2>
        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="name" style={{ border: '1px solid #d1d5db', padding: 10, borderRadius: 8 }} />
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="role" style={{ border: '1px solid #d1d5db', padding: 10, borderRadius: 8 }} />
          <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="model" style={{ border: '1px solid #d1d5db', padding: 10, borderRadius: 8 }} />
          <textarea value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} placeholder="systemPrompt" rows={8} style={{ border: '1px solid #d1d5db', padding: 10, borderRadius: 8 }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" disabled={loading} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #111827', background: '#111827', color: '#fff', width: 180, cursor: 'pointer' }}>
              {editingId ? 'Save assistant' : 'Create assistant'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #9ca3af', background: '#fff', color: '#111827', cursor: 'pointer' }}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12 }}>Assistants list</h2>
        <div style={{ color: 'white', fontSize: '18px' }}>
          DEBUG COUNT: {assistants?.length}
        </div>
        <div style={{ color: 'white' }}>
          {JSON.stringify(assistants)}
        </div>
        <div style={{ color: 'white' }}>
          {assistants && assistants.map((a) => (
            <div key={a.id}>
              {a.name}
            </div>
          ))}
        </div>
        {loading && assistants.length === 0 ? (
          <p>Loading...</p>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {assistants.map((a) => (
              <div key={a.id} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 12 }}>
                <div><strong>Name:</strong> {a.name}</div>
                <div><strong>Role:</strong> {a.role}</div>
                <div><strong>Model:</strong> {a.model}</div>
                <div style={{ marginTop: 8 }}>
                  <strong>System prompt:</strong>
                  <pre style={{ whiteSpace: 'pre-wrap', marginTop: 6, fontFamily: 'inherit' }}>{a.systemPrompt}</pre>
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => startEdit(a)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #d1d5db', background: '#fff' }}>
                    ✏️ edit
                  </button>
                  <button type="button" onClick={() => handleDelete(a.id)} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #ef4444', background: '#fff', color: '#b91c1c' }}>
                    ❌ delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}
