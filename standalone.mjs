import {readFile,writeFile} from 'node:fs/promises'
const source=path=>readFile(path,'utf8')
const moduleURL=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
// An inline import map keeps the same module graph on file:// without a bundler.
const imports={
  core:moduleURL(await source('vendor/three.core.min.js')),
  three:moduleURL((await source('vendor/three.module.min.js')).replaceAll('./three.core.min.js','core')),
  city:moduleURL((await source('city.js')).replace('./vendor/three.module.min.js','three')),
  motion:moduleURL(await source('motion.js'))
}
const entry=(await source('main.js')).replace('./city.js','city').replace('./motion.js','motion')
const css=await source('style.css')
const scrolling=await source('scroll.js')
const interactions=await source('interactions.js')
let html=(await source('index.html')).replace('<script defer src="/interactions.js"></script>',()=>'<script type="module">'+interactions+'</script>').replace('<script defer src="/scroll.js"></script>',()=>'<script type="module">'+scrolling+'</script>').replace(/.*fonts.googleapis.com.*\n/,'')
  .replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+css+'</style>')
  .replace(/<script type="importmap">.*<\/script>/,()=>'<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">'+entry+'</script>')
for(const name of ['mark','wordmark','vendor/kaaty-pos','vendor/kaaty-kds','vendor/menu','vendor/token']){
  html=html.replaceAll('/'+name+'.png','data:image/png;base64,'+(await readFile(name+'.png')).toString('base64'))
}
html=html.replaceAll('/vendor/white_logo.png','data:image/png;base64,'+
  (await readFile('vendor/white_logo.png')).toString('base64'))
// Offline links stay within the preview. Live submissions require the Node server.
function links(s){
  return s.replaceAll('href="/#what-we-build"','href="FullStop.html#what-we-build"').replaceAll('href="/terms','href="Terms.html').replaceAll('href="/cookies','href="Cookies.html').replaceAll('href="/privacy','href="Privacy.html').replaceAll('href="/about','href="About.html').replaceAll('href="/contact','href="Contact.html')
    .replaceAll('href="/work','href="Work.html').replaceAll('href="/"','href="FullStop.html"')
}
await writeFile('dist/FullStop.html',links(html))
for(const page of ['Work','About','Contact','Privacy','Terms','Cookies']){
  const doc=(await source(page.toLowerCase()+'.html')).replace(/.*fonts.googleapis.com.*\n/,'')
    .replaceAll('href="/vendor/','href="vendor/')
    .replaceAll('src="/','src="').replace('href="/style.css"','href="style.css"').replace('href="/mark.png"','href="mark.png"')
  await writeFile('dist/'+page+'.html',links(doc))
}
