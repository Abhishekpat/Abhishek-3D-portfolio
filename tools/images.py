"""Turns raw captures into web images. Usage: python tools/images.py SHOTS_DIR OLD_IMG_DIR PROJECTS_3D_DIR"""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps
S,O,D=sys.argv[1:4]; P="public"
def cover(im,w,h,fx=.5,fy=.5): return ImageOps.fit(im.convert("RGB"),(w,h),Image.LANCZOS,centering=(fx,fy))
jobs=[]
def add(src,dst,w,h,q,fx=.5,fy=.5): jobs.append((src,dst,w,h,q,fx,fy))
for k in "watch yobo aeroplane tatvyra shiorra quint libre sasva infinity cubbie naari voicetrace".split(): add(f"{S}/{k}.png",f"{P}/img/work/{k}.webp",1120,700,74,.5,0)
add(f"{O}/carrent.png",f"{P}/img/work/healthai.webp",1120,700,76,.5,0)
add(f"{O}/image8.png",f"{P}/img/work/chat.webp",1120,700,72,.5,.55)
add(f"{O}/image4.png",f"{P}/img/work/court.webp",1120,700,74,.5,.45)
for i in range(48):
    n=round(i*71/47)
    add(f"{D}/site/assets/film/f{1+round(i*70/47):03d}.webp",f"{P}/film/oriel/{i:02d}.webp",1200,675,60)
    add(f"{D}/gym/site/assets/wide/f{n:03d}.webp",f"{P}/film/thousand/{i:02d}.webp",1200,675,56)
for i,k in enumerate("street passage counter lamps court stairs terrace house".split()): add(f"{D}/cafe/site/assets/stills/wide/{k}.webp",f"{P}/film/bebinca/{i:02d}.webp",1200,675,62)
for k in "cardio rack weights lane change desk".split(): add(f"{D}/gym/site/assets/stills/wide/{k}.webp",f"{P}/img/work/thousand-{k}.webp",1280,720,72)
for n,o,w,h,fy in [("hackathon","image8",1200,800,.6),("prize","image1",1100,733,.4),("chess","image3",1100,825,.5),("basketball","image4",968,714,.5),("ideathon","image7",1200,675,.5),("tcs","image12",1200,675,.4),("team","image9",1100,825,.6)]: add(f"{O}/{o}.png",f"{P}/img/me/{n}.webp",w,h,74,.5,fy)
def run(j):
    src,dst,w,h,q,fx,fy=j
    im=Image.open(src); im.load(); cover(im,w,h,fx,fy).save(dst,"WEBP",quality=q,method=5); return os.path.getsize(dst),dst
Image.MAX_IMAGE_PIXELS=None
with ThreadPoolExecutor(10) as ex: r=list(ex.map(run,jobs))
im=Image.open(f"{O}/image.png").convert("RGBA"); im=im.crop(im.getbbox()); im.save(f"{P}/img/me/portrait.webp","WEBP",quality=86,method=6); print("portrait",im.size)
by={}
for s,d in r: k=os.path.dirname(d); by[k]=by.get(k,0)+s
for k,v in by.items(): print(k,round(v/1024),"KB")
print(max(r))
