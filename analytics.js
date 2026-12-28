'use strict'

// Load the container once, after the visitor has allowed analytics.
const analyticsConfig=Object.freeze({
  containerId:'GTM-KZWSQC5Z',
  measurementId:'G-TLH8PYJ63N'
})
const key='benvora-analytics-consent'
let enabled=false
const read=()=>{try{return localStorage.getItem(key)}catch{return null}}
const save=value=>{try{localStorage.setItem(key,value)}catch{}}

function start(){
  if(enabled)return
  enabled=true
  window.dataLayer=window.dataLayer||[]
  // Make the intended destination available to GTM without loading GA4 twice.
  window.dataLayer.push({benvora_ga4_measurement_id:analyticsConfig.measurementId})
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments)}
  window.gtag('js',new Date())
  window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'})
  const script=document.createElement('script')
  script.async=true
  script.src='https://www.googletagmanager.com/gtm.js?id='+analyticsConfig.containerId
  document.head.append(script)
}
function track(name){
  if(enabled&&['enquiry_success','generate_lead','email_click','kaaty_story_click'].includes(name))
    window.dataLayer.push({event:name})
}
document.addEventListener('benvora:enquiry-success',()=>{
  track('enquiry_success')
  track('generate_lead')
})
document.addEventListener('click',event=>{
  const link=event.target.closest('a')
  if(!link)return
  if(link.getAttribute('href')?.startsWith('mailto:'))track('email_click')
  if(link.textContent.trim().includes('Read the Kaaty story'))track('kaaty_story_click')
})
const panel=document.createElement('aside')
panel.setAttribute('aria-label','Analytics preferences')
panel.style.cssText='position:fixed;bottom:1rem;left:1rem;right:1rem;max-width:30rem;padding:1rem;background:#0F3436;color:#F7F1E3;z-index:9999;border:1px solid #F7F1E3'
const message=document.createElement('p')
message.textContent='May we use Google Tag Manager and analytics to understand website usage?'
panel.append(message)
function button(label,action){
  const b=document.createElement('button')
  b.type='button';b.textContent=label
  b.style.cssText='margin:0.3rem;padding:0.5rem;color:#0F3436;background:#F7F1E3'
  b.onclick=action;panel.append(b)
}
button('Allow analytics',()=>{save('allow');start();panel.remove()})
button('Decline',()=>{
  save('deny');panel.remove()
  if(enabled)location.reload()
})
const settings=document.createElement('button')
settings.type='button';settings.textContent='Cookie choices'
settings.onclick=()=>document.body.append(panel)
document.querySelector('.footer-legal')?.append(settings)
if(read()==='allow')start()
else if(read()!=='deny')document.body.append(panel)
