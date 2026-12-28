export const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function cover(item){
  if(item.image)return `<img class="cover" alt="${escape(item.alt || '')}" src="${escape(item.image)}">`
  return ''
}
function meta(a){
  return `<small>${escape(a.label)} &middot; ${escape(a.category)}</small>`
}
function byline(a){
  return `<div class="byline">${escape(a.author || 'Benvora')} &nbsp;&middot;&nbsp; ${escape(a.date)}</div>`
}
function row(a,featured=false){
  return `<a class="entry ${featured?(a.image?'journal-feature':'journal-feature text-only'):''}" href="/journal/${escape(a.slug)}">
    ${featured?cover(a):meta(a)}
    <div>${featured?'<small>Featured &nbsp; / &nbsp; </small>'+meta(a):''}
    <h2>${escape(a.title)}</h2><p>${escape(a.summary)}</p>${byline(a)}</div>
    <svg class="link-arrow" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14"><path d="M3 13 13 3M3 3h10v10"/></svg></a>`
}
function article(a,items){
  const related=items.filter(x=>x!==a).sort((x,y)=>Number(y.category===a.category)-Number(x.category===a.category)).slice(0,2)
  return `<a class="back" href="/journal"><svg class="link-arrow" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14"><path d="M13 8H3M3 8l5-5M3 8l5 5"/></svg> Journal</a>
    <article><div>${meta(a)}<h1>${escape(a.title)}</h1>${byline(a)}</div>
    ${cover(a)}
    <div class="prose">${a.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')}</div></article>
    ${related.length?'<h2 class="label">Related articles</h2>'+related.map(x=>row(x)).join(''):''}
    <div class="prompt"><h2>Facing something similar?</h2><a href="/contact">Contact <svg class="link-arrow" aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="14" height="14"><path d="M3 13 13 3M3 3h10v10"/></svg></a></div>`
}
export function renderJournal(a,items){
  return a?article(a,items):`<div class="mast"><h1>Journal<span>.</span></h1>
    <p>Guides, how we build software and news from Benvora.</p></div>
    ${row(items[0],true)}${items.slice(1).map(x=>row(x)).join('')}`
}
