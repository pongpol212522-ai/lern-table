import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE = path.resolve(__dirname, '..');

const OWNER = 'pongpol212522-ai';
const REPO = 'lern-table';
const COMMIT_MESSAGE = process.argv[2] || 'chore: update latest project code';

const EXCLUDE_DIRS = new Set(['node_modules', 'dist', '.git']);
const EXCLUDE_FILES = new Set(['github.md', 'firebase.md', '.env', '.env.local']);

// Read PAT from local github.md (never uploaded to GitHub)
const ghFile = path.join(WORKSPACE, 'github.md');
if (!fs.existsSync(ghFile)) {
  throw new Error('Local github.md not found. Cannot authenticate with GitHub.');
}
const rawGh = fs.readFileSync(ghFile, 'utf8');
const match = rawGh.match(/gh[pousr]_[A-Za-z0-9_]+/);
if (!match) {
  throw new Error('GitHub Personal Access Token not found in github.md');
}
const TOKEN = match[0];

async function gh(endpoint, method = 'GET', body = null) {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, ok: res.ok, data: json };
}

function walkFiles(dir, prefix = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (EXCLUDE_DIRS.has(entry.name)) continue;
      out.push(...walkFiles(full, rel));
    } else {
      if (EXCLUDE_FILES.has(entry.name)) continue;
      if (entry.name.startsWith('.env.') && entry.name !== '.env.example') continue;
      out.push({ full, rel });
    }
  }
  return out;
}

async function main() {
  const refRes = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/main`);
  if (!refRes.ok) {
    throw new Error(`Failed to fetch main ref: ${refRes.status} ${JSON.stringify(refRes.data)}`);
  }
  const latestCommitSha = refRes.data.object.sha;

  const commitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits/${latestCommitSha}`);
  const currentTreeRes = await gh(
    `/repos/${OWNER}/${REPO}/git/trees/${commitRes.data.tree.sha}?recursive=1`
  );
  const existingBlobs = new Map();
  if (currentTreeRes.ok && Array.isArray(currentTreeRes.data?.tree)) {
    for (const item of currentTreeRes.data.tree) {
      if (item.type === 'blob') existingBlobs.set(item.path, item.sha);
    }
  }

  const files = walkFiles(WORKSPACE);
  const treeItems = [];
  let uploadedCount = 0;

  for (const f of files) {
    if (EXCLUDE_FILES.has(f.rel) || f.rel === '.env.local') {
      throw new Error(`Refusing to upload sensitive file: ${f.rel}`);
    }
    const buf = fs.readFileSync(f.full);
    // Compute Git blob SHA-1 locally so we only upload changed/new files!
    const crypto = await import('node:crypto');
    const header = Buffer.from(`blob ${buf.length}\0`);
    const sha1 = crypto.createHash('sha1').update(header).update(buf).digest('hex');

    if (existingBlobs.get(f.rel) === sha1) {
      treeItems.push({ path: f.rel, mode: '100644', type: 'blob', sha: sha1 });
      continue;
    }

    const blobRes = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, 'POST', {
      content: buf.toString('base64'),
      encoding: 'base64',
    });
    if (!blobRes.ok) {
      throw new Error(`Blob upload failed for ${f.rel}: ${blobRes.status}`);
    }
    uploadedCount += 1;
    treeItems.push({ path: f.rel, mode: '100644', type: 'blob', sha: blobRes.data.sha });
  }

  // Create complete tree (without base_tree so deleted local files are also removed remotely)
  const treeRes = await gh(`/repos/${OWNER}/${REPO}/git/trees`, 'POST', {
    tree: treeItems,
  });
  if (!treeRes.ok) {
    throw new Error(`Create tree failed: ${treeRes.status} ${JSON.stringify(treeRes.data)}`);
  }

  if (treeRes.data.sha === commitRes.data.tree.sha) {
    console.log('No changes to push. GitHub is already up to date.');
    return;
  }

  const newCommitRes = await gh(`/repos/${OWNER}/${REPO}/git/commits`, 'POST', {
    message: COMMIT_MESSAGE,
    tree: treeRes.data.sha,
    parents: [latestCommitSha],
  });
  if (!newCommitRes.ok) {
    throw new Error(`Create commit failed: ${newCommitRes.status}`);
  }

  const updateRefRes = await gh(`/repos/${OWNER}/${REPO}/git/refs/heads/main`, 'PATCH', {
    sha: newCommitRes.data.sha,
  });
  if (!updateRefRes.ok) {
    throw new Error(`Update ref failed: ${updateRefRes.status}`);
  }

  console.log(`Pushed ${uploadedCount} changed file(s) -> commit ${newCommitRes.data.sha.slice(0, 7)}`);
  console.log(`Repo: https://github.com/${OWNER}/${REPO}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
