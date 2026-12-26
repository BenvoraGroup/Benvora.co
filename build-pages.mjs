import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('.', import.meta.url))
const output = join(root, 'pages-site')
const pages = ['index', 'about', 'work', 'contact', 'privacy', 'terms', 'cookies']
const assets = ['style.css', 'main.js', 'city.js', 'motion.js', 'scroll.js',
  'contact.js', 'mark.png', 'wordmark.png', 'vendor']

// Keep the source URLs intact for the local server. Only the Pages copy needs
// relative paths and actual HTML filenames under the repository prefix.
await mkdir(output, { recursive: true })
for (const asset of assets) await cp(join(root, asset), join(output, asset), { recursive: true })
for (const page of pages) {
  const html = (await readFile(join(root, page + '.html'), 'utf8'))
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

// A static host cannot process the private intake endpoint.
const contact = (await readFile(join(root, 'contact.js'), 'utf8'))
  .replace("if(location.protocol==='file:'){", 'if(true){')
  .replace('This offline preview cannot send. Open the site with launch.cmd or email hello@benvora.com.',
    'Online submissions are unavailable on this site. Please email hello@benvora.com.')
await writeFile(join(output, 'contact.js'), contact)
await writeFile(join(output, '.nojekyll'), '')
console.log('GitHub Pages site generated in pages-site/')
