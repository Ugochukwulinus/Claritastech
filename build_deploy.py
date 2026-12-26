#!/usr/bin/env python3
"""Builds the standalone deployable site (for GitHub Pages / Netlify / Cloudflare Pages / claritastechnology.com.ng) from /home/claude/site.
The artifact copy of index.html has no doctype/html/head wrapper (the artifact host adds it); a real host needs one."""
import re,shutil,os,sys
SRC=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(SRC,'dist')
shutil.rmtree(OUT,ignore_errors=True); shutil.copytree(SRC,OUT,ignore=shutil.ignore_patterns('.git','*.bak','dist','build_deploy.py'))
h=open(SRC+'/index.html',encoding='utf-8').read()
h=re.sub(r'<meta name="claude:[^>]*>\n?','',h)
TITLE='Claritas Technology | Solar, inverter and battery installation in Nigeria'
h=re.sub(r'<title>.*?</title>','<title>'+TITLE+'</title>',h,count=1)
h=h.replace('content="og-image.jpg"','content="https://claritastechnology.com.ng/og-image.jpg"')
head='<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<link rel="canonical" href="https://claritastechnology.com.ng/">\n'
open(OUT+'/index.html','w',encoding='utf-8').write(head+h.rstrip()+'\n</body>\n</html>\n')
# sitemap: fragments (#solutions) are not separate URLs to search engines, so list the real URL only
open(OUT+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://claritastechnology.com.ng/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n')
CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
open(OUT+'/_headers','w').write(f"""# Netlify and Cloudflare Pages read this file as-is.
/*
  Content-Security-Policy: {CSP}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Frame-Options: DENY
  Cross-Origin-Opener-Policy: same-origin

# Static assets never change under the same name unless you rename them: cache hard at the CDN and in browsers.
/img/*
  Cache-Control: public, max-age=31536000, immutable
/seq/*
  Cache-Control: public, max-age=31536000, immutable
/vid/*
  Cache-Control: public, max-age=31536000, immutable
/logo/*
  Cache-Control: public, max-age=31536000, immutable
/css/*
  Cache-Control: public, max-age=86400, must-revalidate
/js/*
  Cache-Control: public, max-age=86400, must-revalidate
/index.html
  Cache-Control: public, max-age=300, must-revalidate
""")
import json
json.dump({"headers":[{"source":"/(.*)","headers":[{"key":"Content-Security-Policy","value":CSP},{"key":"X-Content-Type-Options","value":"nosniff"},{"key":"Referrer-Policy","value":"strict-origin-when-cross-origin"},{"key":"Strict-Transport-Security","value":"max-age=31536000; includeSubDomains"},{"key":"X-Frame-Options","value":"DENY"}]},{"source":"/(img|seq|vid|logo)/(.*)","headers":[{"key":"Cache-Control","value":"public, max-age=31536000, immutable"}]}]},open(OUT+'/vercel.json','w'),indent=2)
print('built',OUT)
