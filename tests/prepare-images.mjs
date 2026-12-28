import { createRequire } from 'node:module'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW_PATH || process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser = await chromium.launch({ channel:'chrome' })
try {
  const page = await browser.newPage()
  const map = {}
  for (const file of ['menu.png','item.png','payment.png','token.png','kaaty-pos.png','kaaty-kds.png','spark.png']) {
    const input = await readFile('vendor/'+file)
    const result = await page.evaluate(async data => {
      const img = new Image()
      img.src = 'data:image/png;base64,'+data
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width=img.width; canvas.height=img.height
      canvas.getContext('2d').drawImage(img,0,0)
      return canvas.toDataURL('image/webp',0.98).split(',')[1]
    }, input.toString('base64'))
    const output = Buffer.from(result,'base64')
    if (output.length >= input.length) continue
    const next = file.replace('.png','.webp')
    await writeFile('vendor/'+next,output)
    map['vendor/'+file]='vendor/'+next
    console.log(file,input.length,'→',output.length)
  }
  await writeFile('image-map.json',JSON.stringify(map,null,2)+'\n')
  const logo=(await readFile('mark.png')).toString('base64')
  const share=await page.evaluate(async data=>{
    const img=new Image()
    img.src='data:image/png;base64,'+data
    await img.decode()
    const c=document.createElement('canvas');c.width=1200;c.height=630
    const ctx=c.getContext('2d')
    ctx.fillStyle='#174A4C';ctx.fillRect(0,0,1200,630)
    ctx.drawImage(img,72,65,72,72)
    ctx.fillStyle='#F7F1E3';ctx.font='32px sans-serif';ctx.fillText('Benvora',163,113)
    ctx.font='68px Georgia';ctx.fillText('Complex systems.',72,300)
    ctx.fillText('Simple experiences',72,390)
    ctx.fillStyle='#FF8A3D';ctx.beginPath();ctx.arc(665,385,8,0,Math.PI*2);ctx.fill()
    return c.toDataURL('image/png').split(',')[1]
  },logo)
  await writeFile('share.png',Buffer.from(share,'base64'))
  await mkdir('social',{recursive:true})
  for (const [slug,title] of Object.entries({index:'Software for businesses',work:'Our work',
    about:'About Benvora',contact:'Let’s talk',privacy:'Privacy policy',terms:'Terms and conditions',
    cookies:'Cookie policy',journal:'Benvora Journal'})) {
    const card=await page.evaluate(async ({data,title})=>{
      const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
      const c=document.createElement('canvas');c.width=1200;c.height=630
      const ctx=c.getContext('2d')
      ctx.fillStyle='#174A4C';ctx.fillRect(0,0,1200,630)
      ctx.drawImage(img,72,65,72,72)
      ctx.fillStyle='#F7F1E3';ctx.font='32px sans-serif';ctx.fillText('Benvora',163,113)
      ctx.font='68px Georgia';ctx.fillText(title,72,325,1056)
      ctx.fillStyle='#FF8A3D';ctx.beginPath();ctx.arc(83,390,8,0,Math.PI*2);ctx.fill()
      return c.toDataURL('image/png').split(',')[1]
    },{data:logo,title})
    await writeFile('social/'+slug+'.png',Buffer.from(card,'base64'))
  }
} finally { await browser.close() }
