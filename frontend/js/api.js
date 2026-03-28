/**
 * api.js – Zentraler HTTP-Client für alle API-Aufrufe
 * Liest/schreibt den JWT-Token aus dem localStorage.
 */

const API = (() => {
  const BASE = '/api';

  function getToken() {
    return localStorage.getItem('token');
  }

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token   = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    const opts = { method, headers };
    if (body !== undefined) opts.body = JSON.stringify(body);

    const res  = await fetch(BASE + path, opts);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const msg = data.error || `Serverfehler ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }

  // Convenience-Methoden
  const get    = (path)         => request('GET',    path);
  const post   = (path, body)   => request('POST',   path, body);
  const put    = (path, body)   => request('PUT',    path, body);
  const del    = (path)         => request('DELETE', path);

  // Download einer Datei (CSV-Export)
  async function download(path) {
    const token = getToken();
    const res   = await fetch(BASE + path, {
      headers: token ? { 'Authorization': 'Bearer ' + token } : {}
    });
    if (!res.ok) throw new Error('Download fehlgeschlagen.');
    const blob     = await res.blob();
    const url      = URL.createObjectURL(blob);
    const a        = document.createElement('a');
    const filename = (res.headers.get('Content-Disposition') || '').match(/filename="(.+)"/)?.[1] || 'export.csv';
    a.href     = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return { get, post, put, del, download, getToken };
})();
