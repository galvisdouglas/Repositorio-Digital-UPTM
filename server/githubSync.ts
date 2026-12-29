import fs from 'node:fs';
import path from 'node:path';

export interface GitHubSyncRecord {
  syncedAt: string;
  repoOwner: string;
  repoName: string;
  repoFullName: string;
  branch: string;
  commitSha: string;
  commitUrl: string;
  filesSynced: number;
  message: string;
  syncedBy: string;
}

interface GitHubSyncStateFile {
  repoName: string;
  lastSync: GitHubSyncRecord | null;
}

const DEFAULT_REPO_NAME = 'repositorio-digital-uptm';
const SYNC_STATE_PATH = path.resolve(process.cwd(), 'data', 'github-sync-state.json');

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.next',
  '.aistudio',
  'uploads',
  'coverage',
]);

const IGNORED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  'server-debug.log',
  'package-lock.json',
  'repositorio_digital_uptm_codigo_fuente.zip',
  'github-sync-state.json',
]);

const MAX_FILE_BYTES = 1_500_000; // 1.5 MB per file cap for GitHub Git Data API

export function readSyncState(): GitHubSyncStateFile {
  try {
    if (fs.existsSync(SYNC_STATE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(SYNC_STATE_PATH, 'utf-8')) as Partial<GitHubSyncStateFile>;
      return {
        repoName:
          typeof parsed.repoName === 'string' && parsed.repoName.trim()
            ? parsed.repoName.trim()
            : DEFAULT_REPO_NAME,
        lastSync: parsed.lastSync || null,
      };
    }
  } catch (err) {
    console.error('[GitHub Sync] Error reading sync state:', err);
  }
  return { repoName: DEFAULT_REPO_NAME, lastSync: null };
}

export function writeSyncState(state: GitHubSyncStateFile): void {
  const dir = path.dirname(SYNC_STATE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(SYNC_STATE_PATH, JSON.stringify(state, null, 2), 'utf-8');
}

function collectWorkspaceFiles(rootDir: string, currentDir = rootDir): { repoPath: string; fullPath: string }[] {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const collected: { repoPath: string; fullPath: string }[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.DS_Store')) continue;
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      collected.push(...collectWorkspaceFiles(rootDir, fullPath));
    } else if (entry.isFile()) {
      if (IGNORED_FILES.has(entry.name)) continue;
      if (entry.name.endsWith('.zip') || entry.name.endsWith('.log')) continue;
      const stat = fs.statSync(fullPath);
      if (stat.size > MAX_FILE_BYTES) continue;
      collected.push({ repoPath: relPath, fullPath });
    }
  }
  return collected;
}

async function githubApi<T>(
  token: string,
  endpoint: string,
  init: RequestInit = {},
): Promise<{ status: number; ok: boolean; data: T }> {
  const response = await fetch(`https://api.github.com${endpoint}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'Repositorio-Digital-UPTMKR',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  let data = {} as T;
  if (text) {
    try {
      data = JSON.parse(text) as T;
    } catch {
      data = { message: text } as unknown as T;
    }
  }
  return { status: response.status, ok: response.ok, data };
}

export async function syncWorkspaceToGitHub(params: {
  token: string;
  owner: string;
  repoName: string;
  commitMessage?: string;
  catalogSnapshot?: Record<string, unknown> | null;
}): Promise<GitHubSyncRecord> {
  const cleanRepo = params.repoName.trim().replace(/[^a-zA-Z0-9._-]/g, '');
  if (!cleanRepo) {
    throw new Error('Nombre de repositorio inválido.');
  }
  const owner = params.owner;

  // 1. Check repository or create it automatically under the connected GitHub account
  let defaultBranch = 'main';
  const repoCheck = await githubApi<{ default_branch?: string; message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}`,
  );

  if (repoCheck.status === 404) {
    const createResp = await githubApi<{ default_branch?: string; message?: string }>(
      params.token,
      '/user/repos',
      {
        method: 'POST',
        body: JSON.stringify({
          name: cleanRepo,
          description: 'Repositorio Digital Institucional UPTM Kléber Ramírez',
          private: false,
          auto_init: true,
        }),
      },
    );
    if (!createResp.ok) {
      throw new Error(createResp.data?.message || 'No se pudo crear el repositorio en GitHub.');
    }
    defaultBranch = createResp.data?.default_branch || 'main';
  } else if (!repoCheck.ok) {
    throw new Error(repoCheck.data?.message || 'No se pudo acceder al repositorio en GitHub.');
  } else {
    defaultBranch = repoCheck.data?.default_branch || 'main';
  }

  // 2. Get current HEAD commit and base tree (initialize README if repo is completely empty)
  let refResp = await githubApi<{ object?: { sha: string }; message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
  );

  if (refResp.status === 404 || refResp.status === 409) {
    // Empty repository with no commits yet -> initialize via Contents API
    const initReadme = await githubApi<{ commit?: { sha: string }; message?: string }>(
      params.token,
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/contents/README.md`,
      {
        method: 'PUT',
        body: JSON.stringify({
          message: 'Inicializar repositorio digital UPTM',
          content: Buffer.from('# Repositorio Digital Institucional UPTM\n', 'utf-8').toString('base64'),
          branch: defaultBranch,
        }),
      },
    );
    if (!initReadme.ok) {
      throw new Error(initReadme.data?.message || 'No se pudo inicializar el repositorio vacío en GitHub.');
    }
    refResp = await githubApi<{ object?: { sha: string }; message?: string }>(
      params.token,
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/ref/heads/${encodeURIComponent(defaultBranch)}`,
    );
  }

  if (!refResp.ok || !refResp.data?.object?.sha) {
    throw new Error(refResp.data?.message || `No se pudo leer la rama "${defaultBranch}" en GitHub.`);
  }

  const headCommitSha = refResp.data.object.sha;
  const commitInfo = await githubApi<{ tree?: { sha: string }; message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/commits/${headCommitSha}`,
  );
  if (!commitInfo.ok || !commitInfo.data?.tree?.sha) {
    throw new Error(commitInfo.data?.message || 'No se pudo leer el árbol base del commit actual.');
  }

  // 3. Collect workspace files + optional catalog snapshot and upload blobs in small concurrent batches
  const files = collectWorkspaceFiles(process.cwd());
  const treeItems: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

  const createBlob = async (repoPath: string, buffer: Buffer) => {
    const blobResp = await githubApi<{ sha?: string; message?: string }>(
      params.token,
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/blobs`,
      {
        method: 'POST',
        body: JSON.stringify({
          content: buffer.toString('base64'),
          encoding: 'base64',
        }),
      },
    );
    if (!blobResp.ok || !blobResp.data?.sha) {
      throw new Error(blobResp.data?.message || `Error subiendo ${repoPath} a GitHub.`);
    }
    treeItems.push({
      path: repoPath,
      mode: '100644',
      type: 'blob',
      sha: blobResp.data.sha,
    });
  };

  const BATCH_SIZE = 6;
  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    const batch = files.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map((f) => createBlob(f.repoPath, fs.readFileSync(f.fullPath))),
    );
  }

  if (params.catalogSnapshot) {
    const snapshotJson = JSON.stringify(params.catalogSnapshot, null, 2);
    await createBlob('respaldos/catalogo_firestore_snapshot.json', Buffer.from(snapshotJson, 'utf-8'));
  }

  // 4. Create new tree
  const newTreeResp = await githubApi<{ sha?: string; message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/trees`,
    {
      method: 'POST',
      body: JSON.stringify({
        base_tree: commitInfo.data.tree.sha,
        tree: treeItems,
      }),
    },
  );
  if (!newTreeResp.ok || !newTreeResp.data?.sha) {
    throw new Error(newTreeResp.data?.message || 'No se pudo construir el árbol de archivos en GitHub.');
  }

  // 5. Create new commit
  const syncedAt = new Date().toISOString();
  const formattedTime = new Date(syncedAt).toLocaleString('es-VE', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });
  const finalMessage =
    params.commitMessage && params.commitMessage.trim()
      ? params.commitMessage.trim()
      : `Sincronización Repositorio Digital UPTM (${formattedTime})`;

  const newCommitResp = await githubApi<{ sha?: string; html_url?: string; message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/commits`,
    {
      method: 'POST',
      body: JSON.stringify({
        message: finalMessage,
        tree: newTreeResp.data.sha,
        parents: [headCommitSha],
      }),
    },
  );
  if (!newCommitResp.ok || !newCommitResp.data?.sha) {
    throw new Error(newCommitResp.data?.message || 'No se pudo crear el commit en GitHub.');
  }

  // 6. Fast-forward branch ref
  const updateRefResp = await githubApi<{ message?: string }>(
    params.token,
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(cleanRepo)}/git/refs/heads/${encodeURIComponent(defaultBranch)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        sha: newCommitResp.data.sha,
        force: false,
      }),
    },
  );
  if (!updateRefResp.ok) {
    throw new Error(updateRefResp.data?.message || 'No se pudo actualizar la rama principal en GitHub.');
  }

  const record: GitHubSyncRecord = {
    syncedAt,
    repoOwner: owner,
    repoName: cleanRepo,
    repoFullName: `${owner}/${cleanRepo}`,
    branch: defaultBranch,
    commitSha: newCommitResp.data.sha,
    commitUrl:
      newCommitResp.data.html_url ||
      `https://github.com/${owner}/${cleanRepo}/commit/${newCommitResp.data.sha}`,
    filesSynced: treeItems.length,
    message: finalMessage,
    syncedBy: owner,
  };

  writeSyncState({ repoName: cleanRepo, lastSync: record });
  return record;
}
