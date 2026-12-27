import {withJournal} from './journal.mjs'
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('.', import.meta.url))
const output = join(root, 'pages-site')
const pages = ['index', 'about', 'work', 'contact', 'privacy', 'terms', 'cookies', 'journal']
const assets = ['style.css', 'main.js', 'city.js', 'motion.js', 'scroll.js',
  'contact.js', 'journal-view.js', 'journal-live.js', 'journal.css', 'mark.png', 'wordmark.png', 'vendor']

// Keep the source URLs intact for the local server. Only the Pages copy needs
// relative paths and actual HTML filenames under the repository prefix.
await mkdir(output, { recursive: true })
for (const asset of assets) await cp(join(root, asset), join(output, asset), { recursive: true })
for (const page of pages) {
  let source=await readFile(join(root,(page==='journal'?'about':page)+'.html'),'utf8')
  if(page==='journal'){
    source=source.replace(' aria-current="page"','').replace('About | Benvora','Journal | Benvora')
      .replace('<script defer src="/scroll.js"></script>','<link rel="stylesheet" href="journal.css"><script type="module" src="journal-live.js"></script>')
      .replace(/<main[\s\S]*?<footer/,'<main class="journal" aria-busy="true">Loading Journal…</main><footer')
  }
  const html = withJournal(source,[],true)
    .replace(/(href|src)="\/([^"]*)"/g, (_, attr, target) => {
      if (attr === 'href') {
        const [, route, suffix = ''] = target.match(/^([^?#]*)(.*)$/)
        if (!route) return 'href="index.html' + suffix + '"'
        if (pages.includes(route)) return 'href="' + route + '.html' + suffix + '"'
      }
      return attr + '="' + (target || 'index.html') + '"'
    })
    .replaceAll('"/vendor/three.module.min.js"', '"./vendor/three.module.min.js"')
  await writeFile(join(output, page + '.html'), html)
}

// Publish only the HTTP action URL. Admin credentials stay on the operator's machine.
const contact = (await readFile(join(root, 'contact.js'), 'utf8'))
  .replace("'/api/intake'", "'https://precious-grouse-682.convex.site/public/enquiries'")
await writeFile(join(output, 'contact.js'), contact)
await writeFile(join(output, '.nojekyll'), '')

// The dashboard shell is public. Only authenticated requests can access data.
const studio=join(output,'admin')
await mkdir(studio,{recursive:true})
for(const ext of ['css','js'])await cp(join(root,'admin/dashboard.'+ext),join(studio,'app.'+ext))
const login=(await readFile(join(root,'admin/dashboard.html'),'utf8'))
  .replaceAll('/admin/app.','./app.').replace('/mark.png','../mark.png')
  .replace('<body>','<body data-online>')
  .replace(/Private workspace.*?Development/,'Private workspace · Production')
  .replace('Paste the sign-in code from your local terminal','Paste your one-time code from Convex Studio')
  .replace('<head>',`<head><meta name="robots" content="noindex,nofollow">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src https://precious-grouse-682.convex.site; img-src 'self' blob: https:; base-uri 'none'; form-action 'none'; object-src 'none'">`)
  .replace('<form id="login">','<form id="login"><p><a target="_blank" rel="noopener noreferrer" href="https://dashboard.convex.dev/d/precious-grouse-682/functions">Open production Convex</a> and run studio:issueCode with {}. The code expires in five minutes.</p>')
await writeFile(join(studio,'index.html'),login)
