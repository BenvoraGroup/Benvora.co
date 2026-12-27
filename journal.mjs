import {readFile} from 'node:fs/promises'

import {articles as published} from './articles.mjs'
const preview=process.env.NODE_ENV!=='production'
import {escape,renderJournal} from './journal-view.js'
export function withJournal(html,items=published,force=false){
  if(!force && items.length<3 && (!preview || process.env.BENVORA_JOURNAL==='convex'))return html
  return html.replace('</head>', '<style>@media(max-width:760px){header .brand span{display:none}header nav a{font-size:14px}header nav{gap:3vw}}</style></head>').replace(/(<nav aria-label="(?:Main|Pages)">[\s\S]*?About<\/a>)/g,'$1<a href="/journal">Journal</a>')
}

export async function journal(path,items=published){
  if(!items.length)return
  const a=items.find(x=>path==='/journal/'+x.slug)
  if(!a && path!=='/journal')return
  const template=await readFile(new URL('about.html',import.meta.url),'utf8')
  const css=await readFile(new URL('journal.css',import.meta.url),'utf8')
  const title=(a?a.title+' | ':'')+'Journal | Benvora'
  const description=a?.summary||'Guides, engineering stories and company updates from Benvora.'
  const body=renderJournal(a,items)
  // Reuse the company shell without its section snapping on long reads.
  return withJournal(template.slice(0,template.indexOf('<main'))
    .replace(' aria-current="page"','')
    .replace(/<title>.*<\/title>/,()=>`<title>${escape(title)}</title>
      <meta name="description" content="${escape(description)}">
      <meta property="og:title" content="${escape(title)}">
      <meta property="og:description" content="${escape(description)}">
      ${a?.image?'<meta property="og:image" content="'+escape(a.image)+'">':''}
      ${preview?'<meta name="robots" content="noindex,nofollow">':''}`)
    .replace('<script defer src="/scroll.js"></script>',()=>'<style>'+css+'</style>')+
    '<main class="journal">'+body+'</main>'+
    template.slice(template.indexOf('<footer')),items)
}



