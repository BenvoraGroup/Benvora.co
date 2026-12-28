"use node"
import jpeg from 'jpeg-js'
import png from 'pngjs'
import {internalAction} from './_generated/server'
import {v} from 'convex/values'

// Decode bounded raster input. Fresh encoding discards metadata and trailing bytes.
export function cleanImage(bytes){
  const b=Buffer.from(bytes)
  if(!b.length||b.length>4000000)throw Error('Invalid size')
  if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'){
    const w=b.readUInt32BE(16),h=b.readUInt32BE(20)
    if(!w||!h||w*h>4000000||Math.max(w,h)>4096)throw Error('Invalid dimensions')
    const {data}=png.PNG.sync.read(b,{checkCRC:true})
    return new Blob([png.PNG.sync.write({data,width:w,height:h})],{type:'image/png'})
  }
  if(b[0]!==255||b[1]!==216)throw Error('Choose JPEG or PNG')
  const img=jpeg.decode(b,{maxResolutionInMP:4,maxMemoryUsageInMB:64,tolerantDecoding:false})
  if(Math.max(img.width,img.height)>4096)throw Error('Invalid dimensions')
  return new Blob([jpeg.encode(img,95).data],{type:'image/jpeg'})
}
export const sanitize=internalAction({args:{bytes:v.bytes()},handler:async(ctx,{bytes})=>{
  const image=cleanImage(bytes)
  if(image.size>4000000)throw Error('Compressed image too large')
  return ctx.storage.store(image)
}})
