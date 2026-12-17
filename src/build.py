# Construieste public/index.html din template.html + app.js
# Rulare: cd src && python3 build.py
import os
here=os.path.dirname(os.path.abspath(__file__))
tpl=open(os.path.join(here,'template.html'),encoding='utf-8').read()
def hills(back, front):
    return (f'<svg class="scene" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">'
            f'<path fill="{back}" d="M0 54 C 220 8 420 20 620 46 S 1000 6 1240 30 S 1400 44 1440 34 V120 H0Z"/>'
            f'<path fill="{front}" d="M0 92 C 280 56 560 76 820 84 S 1220 64 1440 78 V120 H0Z"/></svg>')
out=tpl.replace('@@BOOK@@','<div id="book-home"></div>')
out=out.replace('@@SCENE@@',hills('#BFE0C6','#FBF6EE')).replace('@@SCENE2@@',hills('#4FAE63','#17483A'))
out=out.replace('@@SCRIPT@@',open(os.path.join(here,'app.js'),encoding='utf-8').read())
open(os.path.join(here,'..','public','index.html'),'w',encoding='utf-8').write(out)
print(len(out)//1024,'KB')
import shutil, glob
for pg in glob.glob(os.path.join(here,'pages','*.html')):
    shutil.copy(pg, os.path.join(here,'..','public',os.path.basename(pg)))
    print('copiat', os.path.basename(pg))
