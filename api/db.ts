// LabTech Nexus LIMS — Pure Google Drive & Google Sheets API Bridge (Zero Vercel Blob Dependency)

const DEFAULT_GDRIVE_WEBAPP_URL =
  'https://script.google.com/macros/s/AKfycbzeBLVjvzuCjTbdGObsYoB9ka5EHYFSkRe7-vVlsmIveG9z0IT5s-6Pkl0x3Nsxt_A/exec';
const API_SECRET = 'labtech-gdrive-2026';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};
const NO_STORE_HEADERS = {
  ...CORS_HEADERS,
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: NO_STORE_HEADERS });
}

function getActiveDriveUrl(): string {
  const envUrl = (globalThis as unknown as { process?: { env?: Record<string, string> } }).process?.env?.GDRIVE_WEBAPP_URL;
  if (envUrl && envUrl.trim().startsWith('https://script.google.com/')) {
    return envUrl.trim();
  }
  return DEFAULT_GDRIVE_WEBAPP_URL;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const action = url.searchParams.get('action') || 'loadDb';

    if (action === 'file') {
      return jsonRes({ ok: false, error: 'Legacy Vercel Blob file proxy retired; files are served from Google Drive' }, 410);
    }

    if (url.searchParams.get('secret') !== API_SECRET) {
      return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
    }

    const driveUrl = getActiveDriveUrl();
    const sep = driveUrl.includes('?') ? '&' : '?';
    const dRes = await fetch(`${driveUrl}${sep}action=loadDb&secret=${encodeURIComponent(API_SECRET)}`, {
      redirect: 'follow',
      cache: 'no-store',
    });

    if (!dRes.ok) {
      return jsonRes({ ok: false, error: `Google Drive bridge HTTP ${dRes.status}` }, 502);
    }

    const dJson = (await dRes.json()) as {
      ok?: boolean;
      rev?: number;
      updatedAt?: string;
      state?: unknown;
      error?: string;
    };

    if (!dJson?.ok) {
      return jsonRes({ ok: false, error: dJson?.error || 'Google Drive bridge returned error' }, 502);
    }

    return jsonRes({
      ok: true,
      storage: 'gdrive',
      driveConnected: true,
      driveUrl,
      rev: dJson.rev || 0,
      updatedAt: dJson.updatedAt || null,
      state: dJson.state ?? null,
    });
  } catch (err) {
    console.error('[api/db GET error]', err);
    return jsonRes({ ok: false, error: String(err) }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    if (!body || body.secret !== API_SECRET) {
      return jsonRes({ ok: false, error: 'Unauthorized' }, 401);
    }

    const driveUrl = getActiveDriveUrl();

    if (body.action === 'setDriveUrl') {
      return jsonRes({
        ok: true,
        storage: 'gdrive',
        driveConnected: Boolean(driveUrl),
        driveSynced: true,
        driveUrl,
      });
    }

    if (body.action === 'uploadBatch' && Array.isArray(body.files)) {
      const files = body.files as {
        fileName: string;
        mimeType?: string;
        base64Data: string;
        folderId?: string;
        category?: string;
        serverPath?: string;
        overwrite?: boolean;
      }[];

      const gRes = await fetch(driveUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: API_SECRET, action: 'uploadBatch', files }),
      });

      if (gRes.ok) {
        const gOut = (await gRes.json().catch(() => null)) as {
          ok?: boolean;
          results?: { fileName: string; ok: boolean; driveId?: string; viewUrl?: string }[];
        } | null;
        if (gOut?.ok && Array.isArray(gOut.results)) {
          return jsonRes(gOut);
        }
      }

      const results: { fileName: string; ok: boolean; driveId?: string; viewUrl?: string; folderId?: string; error?: string }[] = [];
      for (const f of files) {
        if (!f || !f.base64Data) continue;
        const singleRes = await fetch(driveUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            secret: API_SECRET,
            action: 'uploadFile',
            fileName: f.fileName,
            mimeType: f.mimeType,
            base64Data: f.base64Data,
            folderId: f.folderId,
            category: f.category,
            serverPath: f.serverPath,
            overwrite: f.overwrite,
          }),
        }).catch(() => null);

        if (singleRes?.ok) {
          const sOut = (await singleRes.json().catch(() => null)) as { ok?: boolean; driveId?: string; viewUrl?: string } | null;
          if (sOut?.ok && sOut.driveId) {
            results.push({ fileName: f.fileName, ok: true, driveId: sOut.driveId, viewUrl: sOut.viewUrl, folderId: f.folderId });
            continue;
          }
        }
        results.push({ fileName: f.fileName, ok: false, folderId: f.folderId, error: 'Google Drive upload failed' });
      }
      return jsonRes({ ok: results.every((r) => r.ok), results });
    }

    if (body.action === 'uploadFile' && body.base64Data) {
      const gRes = await fetch(driveUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          secret: API_SECRET,
          action: 'uploadFile',
          fileName: body.fileName,
          mimeType: body.mimeType,
          base64Data: body.base64Data,
          folderId: body.folderId,
          category: body.category,
          serverPath: body.serverPath,
          overwrite: body.overwrite,
        }),
      });

      if (!gRes.ok) {
        return jsonRes({ ok: false, error: `Google Drive upload HTTP ${gRes.status}` }, 502);
      }
      const gOut = (await gRes.json().catch(() => null)) as { ok?: boolean; driveId?: string; viewUrl?: string; error?: string } | null;
      if (!gOut?.ok) {
        return jsonRes({ ok: false, error: gOut?.error || 'Google Drive upload failed' }, 502);
      }
      return jsonRes(gOut);
    }

    if (body.action === 'saveDb' && body.state) {
      const rev = Date.now();
      const updatedAt = new Date().toISOString();
      const gRes = await fetch(driveUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ secret: API_SECRET, action: 'saveDb', rev, state: body.state }),
      });

      if (!gRes.ok) {
        return jsonRes({ ok: false, error: `Google Drive save HTTP ${gRes.status}` }, 502);
      }
      const gOut = (await gRes.json().catch(() => null)) as { ok?: boolean; rev?: number; updatedAt?: string; error?: string } | null;
      if (!gOut?.ok) {
        return jsonRes({ ok: false, error: gOut?.error || 'Google Drive save failed' }, 502);
      }

      return jsonRes({
        ok: true,
        storage: 'gdrive',
        rev: gOut.rev || rev,
        updatedAt: gOut.updatedAt || updatedAt,
        driveSynced: true,
      });
    }

    return jsonRes({ ok: false, error: 'Unknown action' }, 400);
  } catch (err) {
    console.error('[api/db POST error]', err);
    return jsonRes({ ok: false, error: String(err) }, 500);
  }
}
