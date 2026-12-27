import {readFile} from 'node:fs/promises'

import {articles as published} from './articles.mjs'
const preview=process.env.NODE_ENV!=='production'
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function withJournal(html,items=published){
  if(items.length<3 && (!preview || process.env.BENVORA_JOURNAL==='convex'))return html
  return html.replace('</head>', '<style>@media(max-width:760px){header .brand span{display:none}header nav a{font-size:14px}header nav{gap:3vw}}</style></head>').replace(/(<nav aria-label="(?:Main|Pages)">[\s\S]*?About<\/a>)/g,'$1<a href="/journal">Journal</a>')
}

function cover(item){
  if(item.image)return `<img class="cover" alt="${escape(item.alt || '')}" src="${escape(item.image)}">`
  return `<div class="cover placeholder"><small>${escape(item.label)} &middot; Image placeholder</small></div>`
}
function meta(a){
  return `<small>${escape(a.label)} &middot; ${escape(a.category)}</small>`
}
function byline(a){
  return `<div class="byline">${escape(a.author || 'Benvora')} &nbsp;&middot;&nbsp; ${escape(a.date)}</div>`
}
function row(a,featured=false){
  return `<a class="entry ${featured?'journal-feature':''}" href="/journal/${escape(a.slug)}">
    ${featured?cover(a):meta(a)}
    <div>${featured?'<small>Featured &nbsp; / &nbsp; </small>'+meta(a):''}
    <h2>${escape(a.title)}</h2><p>${escape(a.summary)}</p>${byline(a)}</div>
    <span aria-hidden="true">↗</span></a>`
}
function article(a,items){
  const related=items.filter(x=>x!==a).sort((x,y)=>Number(y.category===a.category)-Number(x.category===a.category)).slice(0,2)
  return `<a class="back" href="/journal">&larr; Journal</a>
    <article><div>${meta(a)}<h1>${escape(a.title)}</h1>${byline(a)}</div>
    ${cover(a)}
    <div class="prose">${a.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')}</div></article>
    ${related.length?'<h2 class="label">Related articles</h2>'+related.map(x=>row(x)).join(''):''}
    <div class="prompt"><h2>Facing something similar?</h2><a href="/contact">Contact ↗</a></div>`
}
export async function journal(path,items=published){
  if(!items.length)return
  const a=items.find(x=>path==='/journal/'+x.slug)
  if(!a && path!=='/journal')return
  const template=await readFile(new URL('about.html',import.meta.url),'utf8')
  const css=await readFile(new URL('journal.css',import.meta.url),'utf8')
  const title=(a?a.title+' | ':'')+'Journal | Benvora'
  const description=a?.summary||'Guides, engineering stories and company updates from Benvora.'
  const body=a?article(a,items):`<div class="mast"><h1>Journal<span>.</span></h1>
    <p>Guides, how we build software and news from Benvora.</p></div>
    ${row(items[0],true)}${items.slice(1).map(x=>row(x)).join('')}`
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



