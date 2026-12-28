import {protect} from './protect.mjs'
import { cp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join, dirname, posix } from 'node:path'
import { escape, renderJournal } from './journal-view.js'
import { articles as seedExamples } from './articles.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const mode = process.env.BENVORA_PAGES_MODE || 'project'
if (!['project', 'domain'].includes(mode)) throw Error('Unknown Pages mode')
const prefix = mode === 'project' ? '/soemthing/' : '/'
const origin = 'https://www.benvora.co.in'
const convexSite = process.env.BENVORA_CONVEX_SITE_URL || 'https://precious-grouse-682.convex.site'
if (!/^https:\/\/[a-z0-9-]+\.convex\.site$/.test(convexSite)) throw Error('Invalid Convex site URL')
const out = join(root, 'pages-site')
const pages = {
  index: ['Benvora | Software Engineering for Businesses', 'Benvora is an Indian software engineering company building websites, applications, custom software, AI automation and cloud solutions.'],
  work: ['Our Work | Benvora', 'Explore Kaaty, Benvora’s campus food ordering and kitchen operations platform, and see how its systems connect.'],
  about: ['About | Benvora', 'Meet Benvora, an Indian software engineering startup building digital products and technology solutions for businesses.'],
  contact: ['Contact | Benvora', 'Discuss your website, mobile app, custom software, AI automation, product or cloud project with Benvora.'],
  privacy: ['Privacy Policy | Benvora', 'How Benvora handles information submitted through its website enquiry form.'],
  terms: ['Terms and Conditions | Benvora', 'Terms for using Benvora’s public website and submitting project enquiries.'],
  cookies: ['Cookie Policy | Benvora', 'Learn about browser storage and cookie choices on the Benvora website.']
}
const read = file => readFile(join(root, file), 'utf8')
const write = async (file, data) => {
  await mkdir(dirname(join(out, file)), { recursive: true })
  await writeFile(join(out, file), data)
}
const absolute = file => origin + '/' + (file === 'index.html' ? '' : file)

// Only explicitly approved published posts enter the static build. A failed
// fetch fails the deployment, preserving the last successful Pages release.
const approved = new Set((process.env.BENVORA_JOURNAL_APPROVED_SLUGS || '')
  .split(',').map(s => s.trim()).filter(Boolean))
let articles = []
const journalEnabled = process.env.BENVORA_JOURNAL_ENABLED === 'true'
console.log(`Journal configuration: enabled=${journalEnabled}, approved slug count=${approved.size}`)
// Fail an enabled build with an actionable error instead of replacing the site
// with a release that silently omits the Journal.
if (journalEnabled && approved.size < 3) {
  throw Error('Journal requires at least 3 comma-separated unique slugs in BENVORA_JOURNAL_APPROVED_SLUGS')
}
if (!journalEnabled) console.log('Journal disabled. Set BENVORA_JOURNAL_ENABLED to exactly true to enable it.')
if (process.env.BENVORA_JOURNAL_ENABLED==='true' && approved.size >= 3) {
  const response = await fetch('https://precious-grouse-682.convex.cloud/api/query', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: 'journal:list', args: {}, format: 'json' }),
    signal: AbortSignal.timeout(15000)
  })
  const result = await response.json()
  if (!response.ok || result.status !== 'success' || !Array.isArray(result.value)) throw Error('Journal unavailable')
  const valid = result.value.filter(a => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug)
    && a.title && a.summary && a.author && Number.isFinite(Date.parse(a.date))
    && Array.isArray(a.paragraphs) && a.paragraphs.some(p => p.trim()))
  for(const item of valid){
    if(item.image && !/^(?:\/vendor\/[\w.-]+\.(?:jpg|jpeg|png|webp)|https:\/\/precious-grouse-682\.convex\.cloud\/api\/storage\/[\w-]+)$/i.test(item.image))throw Error('Invalid cover URL')
  }
  const confirmed = valid.filter(a => approved.has(a.slug))
  console.log(`Journal production records: published=${result.value.length}, valid=${valid.length}, approved matches=${confirmed.length}`)
  if (confirmed.length < 3) {
    const validSlugs = new Set(valid.map(a => a.slug))
    const unmatched = [...approved].filter(slug => !validSlugs.has(slug))
    throw Error(`Journal requires 3 matching valid published production articles. Unmatched approved slugs: ${unmatched.join(', ') || '(none)'}`)
  }
  // Once three real posts are confirmed, newly published Studio posts enter
  // automatically. Unconfirmed original seed examples remain excluded.
  const examples = new Set(seedExamples.map(a => a.slug))
  if (confirmed.length >= 3) articles = valid.filter(a => approved.has(a.slug) || !examples.has(a.slug))
  articles.sort((a,b) => Date.parse(b.date) - Date.parse(a.date))
}

// The output is generated exclusively by this script.
await rm(out, { recursive: true, force: true })
await mkdir(out, { recursive: true })
for (const asset of ['style.css','main.js','city.js','motion.js','scroll.js','interactions.js','contact.js',
  'mark.png','wordmark.png','share.png','social','vendor','journal.css']) {
  await cp(join(root, asset), join(out, asset), { recursive: true })
}
await write('contact.js',(await read('contact.js'))
  .replace("'/api/intake'",JSON.stringify(convexSite+'/public/enquiries')))
const imageMap = JSON.parse(await read('image-map.json'))
const measurementId = process.env.BENVORA_GA4_ID || ''
if (measurementId && !/^G-[A-Z0-9]+$/.test(measurementId)) throw Error('Invalid GA4 measurement ID')
if (measurementId) {
  await cp(join(root,'analytics.js'),join(out,'analytics.js'))
  await write('analytics-config.js','export const measurementId='+JSON.stringify(measurementId)+';\n')
}
const routes = new Map([['/', 'index.html'], ...Object.keys(pages).filter(p => p !== 'index').map(p => ['/'+p,p+'.html'])])
if (articles.length) {
  routes.set('/journal','journal.html')
  for (const a of articles) routes.set('/journal/'+a.slug,'journal/'+a.slug+'.html')
}
function local(target, file) {
  if (!target.startsWith('/')) return target
  const [, path, suffix] = target.match(/^([^?#]*)(.*)$/)
  const dest = routes.get(path) || path.slice(1)
  const mapped = imageMap[dest] || dest
  if (mode === 'domain') return (path === '/' ? '/' : '/' + mapped) + suffix
  const relative = posix.relative(posix.dirname(file), mapped) || 'index.html'
  return (relative.startsWith('.') ? relative : './'+relative) + suffix
}
function decorate(html, file, title, description, article) {
  const url = absolute(file)
  const socialPage=file.split('/')[0].replace('.html','')
  const image = article && /^https:\/\//.test(article.image || '') ? article.image :
    origin + '/social/' + (article?'journal':socialPage) + '.png'
  const schema = [{ '@context':'https://schema.org', '@type':'Organization',
    '@id':origin+'/#organization', name:'Benvora', url:origin+'/', logo:origin+'/mark.png',
    description:'Indian software engineering company building digital products and software for businesses.' }]
  if (file !== 'index.html') schema.push({ '@context':'https://schema.org', '@type':'BreadcrumbList',
    itemListElement:[{ '@type':'ListItem', position:1, name:'Home', item:origin+'/' },
      ...(article ? [{ '@type':'ListItem', position:2, name:'Journal', item:origin+'/journal.html' }] : []),
      { '@type':'ListItem', position:article?3:2, name:title.split(' | ')[0], item:url }] })
  if (article) schema.push({ '@context':'https://schema.org', '@type':'Article',
    headline:article.title, description:article.summary, datePublished:new Date(article.date).toISOString(),
    author:{ '@type':'Organization', name:article.author }, mainEntityOfPage:url,
    ...(article.image?.startsWith('/vendor/') ? {image:origin+article.image} : {}) })
  html = html.replace(/<title>.*?<\/title>/s, '<title>'+escape(title)+'</title>')
    .replace('</head>', `<meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${article?'article':'website'}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
</head>`)
  if (measurementId) html = html.replace('</head>','<script type="module" src="/analytics.js"></script></head>')
  if (file === 'contact.html') html = html.replace('<form method="post" action="/api/intake">',
    '<form method="post" action="/api/intake"><noscript><p>Enable JavaScript to send an enquiry, or email hello@benvora.com.</p><style>form button[type=submit]{display:none}</style></noscript>')
  if (articles.length) html = html.replace(/(<nav aria-label="(?:Main|Pages)">[\s\S]*?About<\/a>)/g, '$1<a href="/journal">Journal</a>')
  html = html.replace(/(href|src)="([^"]*)"/g, (_, attr, target) => attr+'="'+local(target,file)+'"')
    .replaceAll('"/vendor/three.module.min.js"', '"'+local('/vendor/three.module.min.js',file)+'"')
  // Relative asset paths also keep the Three.js import graph under the project prefix.
  return protect(html,Boolean(measurementId),convexSite)
}
for (const [page, [title, description]] of Object.entries(pages)) {
  await write(page+'.html', decorate(await read(page+'.html'),page+'.html',title,description))
}
if (articles.length) {
  const template = await read('about.html')
  for (const a of [null, ...articles]) {
    const file = a ? 'journal/'+a.slug+'.html' : 'journal.html'
    const body = renderJournal(a, articles)
    let html = template.replace(' aria-current="page"','').replace(/<main[\s\S]*?<\/main>/, '<main class="journal">'+body+'</main>')
      .replace('</head>', '<link rel="stylesheet" href="/journal.css"></head>')
      .replaceAll('href="/journal/', 'href="/journal/')
    await write(file, decorate(html,file,a?a.title+' | Benvora':'Journal | Benvora',
      a?a.summary:'Engineering stories and company updates from Benvora.',a))
  }
}
const notFound = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Page not found | Benvora</title>
<link rel="icon" type="image/png" href="${prefix}vendor/white_logo.png">
<link rel="stylesheet" href="${prefix}style.css"></head><body><main class="page contact">
<h1>Page not found.</h1><p>This page may have moved.</p><a href="${prefix}">Back to Benvora</a></main></body></html>`
await write('404.html', protect(notFound))
await write('robots.txt', 'User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: '+origin+'/sitemap.xml\n')
await write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  [...routes.values()].map(file => '<url><loc>'+absolute(file)+'</loc></url>').join('')+'</urlset>\n')
await write('.nojekyll','')
// GitHub Actions deployments use the Pages settings for the custom domain.
console.log('Built '+mode+' Pages site; '+articles.length+' approved Journal posts.')
