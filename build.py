import glob,os
src=sorted(glob.glob('src/0*.js'));css=open('src/style.css').read();js='\n'.join(open(f).read() for f in src)
html=f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#000000">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>Cargo Empire</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<style>{css}</style>
</head>
<body>
<script>
{js}
</script>
<script>if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{{}}));</script>
</body>
</html>
'''
os.makedirs('dist',exist_ok=True);open('dist/index.html','w').write(html);print('built',len(html))
import hashlib,re
h=hashlib.sha1(html.encode()).hexdigest()[:10]
if os.path.exists('dist/sw.js'):
    sw=open('dist/sw.js').read();open('dist/sw.js','w').write(re.sub(r"cargoempire-[0-9a-f]+","cargoempire-"+h,sw))
