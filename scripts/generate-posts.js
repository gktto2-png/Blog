import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const postsDir = path.join(rootDir, 'content', 'posts');

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

function parseFrontMatter(raw) {
  const match = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);
  if (!match) return { data: {}, body: raw };

  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (/^["'].*["']$/.test(value)) value = value.slice(1, -1);
    else if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map((item) => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    }
    data[key] = value;
  }
  return { data, body: match[2] };
}

const posts = walk(postsDir)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const relative = path.relative(postsDir, file).split(path.sep);
    const { data, body } = parseFrontMatter(fs.readFileSync(file, 'utf8'));
    const slug = path.basename(file, '.md');
    return {
      slug,
      title: data.title || slug,
      date: data.date || `${relative[0]}-${relative[1]}`,
      category: data.category || 'Uncategorized',
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary || '',
      body,
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

const output = `window.__BLOG_POSTS__ = ${JSON.stringify(posts, null, 2)};\n`;
fs.writeFileSync(path.join(rootDir, 'src', 'posts.js'), output);
