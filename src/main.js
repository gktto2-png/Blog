import { marked } from 'marked';
import './styles.css';

const markdownFiles = import.meta.glob('../content/posts/**/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

marked.use({
  gfm: true,
  breaks: false,
});

function parseFrontMatter(raw) {
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) return { data: {}, body: raw };

  const data = {};
  for (const line of match[1].split('\n')) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map((item) => item.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
    data[key] = value;
  }
  return { data, body: match[2] };
}

function slugFromPath(path) {
  return path.split('/').pop().replace(/\.md$/, '');
}

function monthFromPath(path) {
  const parts = path.split('/');
  const fileIndex = parts.length - 1;
  return `${parts[fileIndex - 2]}-${parts[fileIndex - 1]}`;
}

const posts = Object.entries(markdownFiles).map(([path, raw]) => {
  const { data, body } = parseFrontMatter(raw);
  const slug = slugFromPath(path);
  return {
    slug,
    title: data.title || slug,
    date: data.date || monthFromPath(path).replace('-', '-'),
    category: data.category || 'Uncategorized',
    tags: Array.isArray(data.tags) ? data.tags : [],
    summary: data.summary || '',
    body,
  };
}).sort((a, b) => b.date.localeCompare(a.date));

const app = document.querySelector('#app');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
}

function getMonth(date) {
  return date.slice(0, 7);
}

function monthLabel(month) {
  const [year, number] = month.split('-');
  return `${year}년 ${Number(number)}월`;
}

function shell(content) {
  app.innerHTML = `
    <header class="site-header">
      <a class="brand" href="#/" aria-label="홈으로">
        <span class="brand-mark">M</span>
        <span>My Journal</span>
      </a>
      <nav class="nav" aria-label="주요 메뉴">
        <a href="#/" data-route="/">Home</a>
        <a href="#/about" data-route="/about">About</a>
        <a href="#/blog" data-route="/blog">Blog</a>
      </nav>
    </header>
    <main>${content}</main>
    <footer class="site-footer">
      <p>&copy; ${new Date().getFullYear()} My Journal</p>
    </footer>
  `;

  const current = getRoute();
  document.querySelectorAll('.nav a').forEach((link) => {
    const active = link.dataset.route === current || (current.startsWith('/post/') && link.dataset.route === '/blog');
    link.classList.toggle('active', active);
  });
}

function getRoute() {
  return location.hash.replace(/^#/, '') || '/';
}

function homePage() {
  const latest = posts.slice(0, 3);
  shell(`
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">WELCOME TO MY JOURNAL</p>
        <h1>작은 기록이<br><em>큰 이야기가 됩니다.</em></h1>
        <p class="hero-description">배움과 경험을 차분하게 기록하고, 나누고 싶은 생각을 담습니다.</p>
        <a class="button" href="#/blog">전체 글 보기 <span aria-hidden="true">→</span></a>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="paper paper-one"></div>
        <div class="paper paper-two"></div>
        <div class="circle"></div>
      </div>
    </section>
    <section class="section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">LATEST NOTES</p>
          <h2>최근 글</h2>
        </div>
        <a href="#/blog">모두 보기 →</a>
      </div>
      <div class="post-grid">${latest.map(postCard).join('')}</div>
    </section>
  `);
}

function postCard(post) {
  return `
    <article class="post-card">
      <a href="#/post/${encodeURIComponent(post.slug)}">
        <div class="card-accent"></div>
        <p class="post-meta">${escapeHtml(post.category)} · ${formatDate(post.date)}</p>
        <h3>${escapeHtml(post.title)}</h3>
        <p class="post-summary">${escapeHtml(post.summary)}</p>
        <div class="tag-row">${post.tags.map((tag) => `<span>#${escapeHtml(tag)}</span>`).join('')}</div>
      </a>
    </article>
  `;
}

function blogPage() {
  const categories = [...new Set(posts.map((post) => post.category))];
  const months = [...new Set(posts.map((post) => getMonth(post.date)))];
  const tags = [...new Set(posts.flatMap((post) => post.tags))];
  const route = getRoute();
  const filter = new URLSearchParams(route.split('?')[1] || '');
  const categoryFilter = filter.get('category');
  const tagFilter = filter.get('tag');
  const monthFilter = filter.get('month');
  const filtered = posts.filter((post) =>
    (!categoryFilter || post.category === categoryFilter) &&
    (!tagFilter || post.tags.includes(tagFilter)) &&
    (!monthFilter || getMonth(post.date) === monthFilter));

  shell(`
    <section class="page-header">
      <p class="eyebrow">BLOG</p>
      <h1>모든 기록</h1>
    </section>
    <div class="blog-layout">
      <aside class="sidebar">
        <h2>분류</h2>
        <div class="filter-group">
          <h3>카테고리</h3>
          ${categories.map((category) => `
            <button class="${categoryFilter === category ? 'selected' : ''}" data-filter="category" data-value="${escapeHtml(category)}">
              ${escapeHtml(category)}
            </button>`).join('')}
        </div>
        <div class="filter-group">
          <h3>월별 아카이브</h3>
          ${months.map((month) => `
            <button class="${monthFilter === month ? 'selected' : ''}" data-filter="month" data-value="${month}">
              ${monthLabel(month)}
            </button>`).join('')}
        </div>
        <div class="filter-group">
          <h3>태그</h3>
          <div class="tag-cloud">
            ${tags.map((tag) => `
              <button class="${tagFilter === tag ? 'selected' : ''}" data-filter="tag" data-value="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('')}
          </div>
        </div>
        ${(categoryFilter || tagFilter || monthFilter) ? '<button class="clear-filter" data-clear>필터 지우기</button>' : ''}
      </aside>
      <section class="post-list">
        <p class="result-count">${filtered.length}개의 글</p>
        ${filtered.length ? filtered.map(postCard).join('') : '<p class="empty-state">선택한 조건의 글이 없습니다.</p>'}
      </section>
    </div>
  `);

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.filter;
      const value = button.dataset.value;
      location.hash = `/blog?${type}=${encodeURIComponent(value)}`;
    });
  });
  document.querySelector('[data-clear]')?.addEventListener('click', () => {
    location.hash = '/blog';
  });
}

function postPage(slug) {
  const post = posts.find((item) => item.slug === decodeURIComponent(slug));
  if (!post) {
    shell('<section class="page-header"><h1>글을 찾을 수 없습니다.</h1><a href="#/blog">목록으로</a></section>');
    return;
  }
  document.title = `${post.title} — My Journal`;
  shell(`
    <article class="article">
      <header class="article-header">
        <a class="back-link" href="#/blog">← 글 목록</a>
        <p class="eyebrow">${escapeHtml(post.category)}</p>
        <h1>${escapeHtml(post.title)}</h1>
        <p class="article-meta">${formatDate(post.date)}</p>
        <div class="tag-row">${post.tags.map((tag) => `<a href="#/blog?tag=${encodeURIComponent(tag)}">#${escapeHtml(tag)}</a>`).join('')}</div>
      </header>
      <div class="article-body">${marked.parse(post.body)}</div>
    </article>
  `);
}

function aboutPage() {
  shell(`
    <section class="about">
      <div class="about-card">
        <p class="eyebrow">ABOUT</p>
        <h1>안녕하세요,<br>기록하는 사람입니다.</h1>
        <p>이곳은 일상, 기술, 그리고 배운 것들을 차분하게 정리하는 개인 블로그입니다. 완성된 답보다 성장하는 과정과 좋은 질문을 남기고 싶습니다.</p>
      </div>
      <div class="about-aside">
        <h2>관심 분야</h2>
        <ul>
          <li>개발과 문제 해결</li>
          <li>디자인과 사용성</li>
          <li>책과 일상적인 관찰</li>
        </ul>
      </div>
    </section>
  `);
}

function render() {
  document.title = 'My Journal';
  const route = getRoute();
  if (route === '/') homePage();
  else if (route === '/about') aboutPage();
  else if (route.startsWith('/blog')) blogPage();
  else if (route.startsWith('/post/')) postPage(route.split('/post/')[1]);
  else shell('<section class="page-header"><h1>페이지를 찾을 수 없습니다.</h1></section>');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

window.addEventListener('hashchange', render);
render();
