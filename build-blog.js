// build-blog.js
// Scans every article in the blog/ folder, extracts its details,
// and rewrites the card grid inside blog.html automatically.
//
// Usage:  node build-blog.js
//
// Requirements in each article file (the template already has all of these):
//   <h1 class="article-title">...</h1>          -> card title
//   <span class="article-cat">...</span>        -> category (Stories / Fiqh / Hadeeth)
//   <meta name="description" content="..." />   -> card excerpt
//   <p class="article-meta">Author · D Month YYYY</p> -> author and date
//
// blog.html must contain the two marker comments:
//   <!-- BLOG-CARDS-START -->  and  <!-- BLOG-CARDS-END -->
// Everything between them is regenerated on every run.

const fs = require('fs')
const path = require('path')

const BLOG_DIR = path.join(__dirname, 'blog')
const INDEX_FILE = path.join(__dirname, 'blog.html')
const SKIP_FILES = ['article-template.html']

function extract(regex, text) {
  const m = text.match(regex)
  return m ? m[1].trim() : null
}

function escapeHtml(s) {
  return s.replace(/&(?!amp;|lt;|gt;|quot;|#\d+;)/g, '&amp;')
}

// Copy-pasting HTML (especially on Windows, via some clipboard tools or
// browser "smart" text handling) can silently convert straight quotes ( " )
// into curly/smart quotes ( " " ). The regexes below require a literal
// straight quote right after class=, so a single swapped character makes
// ALL tag matches fail at once with no visible difference in the editor.
// Normalizing quotes before matching makes extraction immune to this.
function normalizeQuotes(s) {
  return s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
}

function parseArticle(filename) {
  const raw = fs.readFileSync(path.join(BLOG_DIR, filename), 'utf8')
  const html = normalizeQuotes(raw)

  const title = extract(/<h1 class="article-title">([\s\S]*?)<\/h1>/, html)
  const category = extract(/<span class="article-cat">([\s\S]*?)<\/span>/, html)
  const excerpt = extract(/<meta name="description" content="([\s\S]*?)"\s*\/?>/, html)
  const meta = extract(/<p class="article-meta">([\s\S]*?)<\/p>/, html)

  // Report exactly which field failed instead of a generic message —
  // "missing title, category, or meta" gave no way to tell which one
  // without checking each regex by hand.
  const missing = []
  if (!title) missing.push('title (<h1 class="article-title">)')
  if (!category) missing.push('category (<span class="article-cat">)')
  if (!meta) missing.push('meta (<p class="article-meta">)')

  if (missing.length > 0) {
    console.warn(`  ! Skipping ${filename} — missing: ${missing.join(', ')}`)
    return null
  }

  // Date is the part after the last "·" in the meta line, e.g. "Kaatib Yusuf · 5 July 2026"
  const parts = meta.split('·').map(s => s.trim())
  const dateText = parts[parts.length - 1]
  const date = new Date(dateText)
  if (isNaN(date.getTime())) {
    console.warn(`  ! Skipping ${filename} — could not read date "${dateText}" (expected e.g. 5 July 2026)`)
    return null
  }

  return {
    file: filename,
    title,
    category: category.toLowerCase(),
    categoryLabel: category,
    excerpt: excerpt || '',
    meta,
    date,
  }
}

function buildCard(a) {
  return `    <a href="/blog/${a.file}" class="blog-card" data-category="${a.category}">
      <span class="blog-card-cat">${escapeHtml(a.categoryLabel)}</span>
      <h2 class="blog-card-title">${escapeHtml(a.title)}</h2>
      <p class="blog-card-excerpt">${escapeHtml(a.excerpt)}</p>
      <span class="blog-card-meta">${escapeHtml(a.meta)}</span>
      <span class="blog-card-read">Read article →</span>
    </a>`
}

function run() {
  if (!fs.existsSync(BLOG_DIR)) {
    console.error('No blog/ folder found next to this script.')
    process.exit(1)
  }
  if (!fs.existsSync(INDEX_FILE)) {
    console.error('No blog.html found next to this script.')
    process.exit(1)
  }

  const files = fs.readdirSync(BLOG_DIR)
    .filter(f => f.endsWith('.html') && !SKIP_FILES.includes(f))

  console.log(`Found ${files.length} article file(s) in blog/`)

  const articles = files
    .map(parseArticle)
    .filter(Boolean)
    .sort((a, b) => b.date - a.date)

  articles.forEach(a => console.log(`  ✓ ${a.file}  [${a.categoryLabel}]  ${a.title}`))

  const cards = articles.map(buildCard).join('\n\n')

  const emptyLine = `    <p class="blog-empty" id="blogEmpty"${articles.length === 0 ? ' style="display:block"' : ''}>No articles in this section yet.</p>`

  const index = fs.readFileSync(INDEX_FILE, 'utf8')
  const START = '<!-- BLOG-CARDS-START -->'
  const END = '<!-- BLOG-CARDS-END -->'

  const startIdx = index.indexOf(START)
  const endIdx = index.indexOf(END)
  if (startIdx === -1 || endIdx === -1) {
    console.error('blog.html is missing the BLOG-CARDS-START / BLOG-CARDS-END markers.')
    console.error('Add both marker comments inside <div class="blog-list"> and run again.')
    process.exit(1)
  }

  const updated =
    index.slice(0, startIdx + START.length) +
    '\n\n' + cards + '\n\n' + emptyLine + '\n\n    ' +
    index.slice(endIdx)

  fs.writeFileSync(INDEX_FILE, updated)
  console.log(`\nblog.html updated with ${articles.length} card(s). Done.`)
}

run()