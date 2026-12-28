import {createHash} from 'node:crypto'
export function protect(html,analytics=false,convexSite="https://precious-grouse-682.convex.site"){
  // Hash the final import map because the module path varies by deployment.
  const map=html.match(/<script type="importmap">(.*?)<\/script>/)?.[1]
  const hash=map?" 'sha256-"+createHash('sha256').update(map).digest('base64')+"'":""
  const policy=[
    "default-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'",
    "script-src 'self'"+hash+(analytics?' https://www.googletagmanager.com':''),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://precious-grouse-682.convex.cloud"+(analytics?' https://www.googletagmanager.com https://*.google-analytics.com':''),
    "connect-src 'self' "+convexSite+(analytics?' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.google.com':'')
  ].join('; ')
  return html.replace(/media="print" onload="[^"]+" /g,'')
    .replace('<head>','<head><meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
}
