# Cắt sáu bức tranh kỹ năng Huyền thoại của chủ app thành từng lớp để app cho cử động.
# Tranh gốc nằm ở máy, trong du-lieu-sach/anh-ky-nang/ (không đưa lên mạng). Kết quả: art/*.png và js/skill-art.js.
# Chạy: python docs/ve-ky-nang.py [thư mục để lưu hình xem thử]
import os, sys, numpy as np
from PIL import Image, ImageFilter, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FROM=os.path.join(ROOT,'du-lieu-sach','anh-ky-nang')
N=320
def cells(n):
    im=Image.open(os.path.join(FROM,n+'.png')).convert('RGB').filter(ImageFilter.MedianFilter(3)); a=np.asarray(im)
    i=((np.arange(N)+.5)*a.shape[0]/N).astype(int); return a[np.ix_(i,i)]
def label(m):   # vùng liền nhau, 4 hướng
    lab=np.zeros(m.shape,int); k=0; sizes=[0]
    for y,x in zip(*np.nonzero(m)):
        if lab[y,x]: continue
        k+=1; st=[(y,x)]; lab[y,x]=k; c=0
        while st:
            b,a=st.pop(); c+=1
            for q,p in ((b+1,a),(b-1,a),(b,a+1),(b,a-1)):
                if 0<=q<m.shape[0] and 0<=p<m.shape[1] and m[q,p] and not lab[q,p]: lab[q,p]=k; st.append((q,p))
        sizes.append(c)
    return lab,sizes
def poly(*pts):
    im=Image.new('1',(N,N)); ImageDraw.Draw(im).polygon([(x*N/1254,y*N/1254) for x,y in pts],fill=1,outline=1); return np.asarray(im).copy()
def grow(m,r):
    for _ in range(r):
        p=np.pad(m,1); m=p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]
    return m
def shrink(m,r): return ~grow(~m,r)
def fill(m,most):
    lab,s=label(~m); edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]); out=m.copy()
    for j in range(1,len(s)):
        if j not in edge and s[j]<=most: out[lab==j]=1
    return out
def solid(m,close=2,holes=40): return fill(shrink(grow(m,close+1),close),holes)
def keep(m,least):
    lab,s=label(m); s=np.array(s); return m&(s[lab]>=least)
def run(n):
    a=cells(n); lit=a.max(2)>62; out={}
    if n=='rong':
        lab,s=label(lit); fire=poly((897,566),(1066,574),(1130,545),(1254,470),(1254,1000),(1190,960),(925,770),(905,690),(893,640))
        d=keep(solid(((lab==np.argmax(s))|(lit&poly((1000,270),(1210,270),(1210,530),(1060,560),(870,560),(870,470),(1000,440))))&~fire,2,60),600)
        out['dragon']=d; out['fire']=keep(lit&fire,30); out['aura']=keep(lit&~grow(d,1)&~grow(fire,2),6)
    if n=='bang':
        bird=poly((20,0),(110,75),(150,10),(200,100),(290,165),(320,235),(375,270),(400,350),(425,350),(500,440),(545,410),(490,360),(530,350),(520,300),(575,285),(640,320),(680,300),(745,350),(770,370),(840,425),(860,390),(900,300),(930,250),(1000,165),(1135,30),(1135,75),(1254,0),(1254,390),(1240,480),(1235,530),(1150,565),(1080,580),(1140,690),(1060,655),(1030,705),(975,690),(985,775),(920,715),(845,680),(840,730),(860,810),(850,835),(900,825),(960,835),(960,890),(1050,890),(1045,1010),(995,1035),(990,950),(940,945),(835,1000),(830,1070),(745,1010),(745,930),(690,880),(640,850),(610,985),(500,1060),(475,985),(410,1060),(265,1085),(330,965),(245,945),(250,1045),(205,1010),(205,910),(270,910),(275,850),(370,845),(330,810),(270,770),(200,810),(220,760),(125,750),(170,680),(40,625),(130,560),(10,480),(0,430),(70,430),(0,290),(20,270),(60,300),(0,150),(10,130),(60,170))
        d=keep(solid(lit&bird,1,80)&grow(bird,1),200)
        b=poly((470,300),(780,280),(870,400),(880,520),(800,600),(850,720),(880,820),(1254,820),(1254,1254),(0,1254),(0,880),(190,880),(330,840),(340,770),(400,640),(440,590),(430,540),(520,500),(490,440))
        x=np.mgrid[:N,:N][1]; y=np.mgrid[:N,:N][0]; lo=grow(~b,14)&(y<205)&~((x<224)&(x>180)&(y>118)&(y<162)); out['body']=d&b; out['left']=d&lo&(x<130); out['right']=d&lo&(x>=196)
        rest=lit&~grow(d,1); top=poly((250,0),(1100,0),(1100,440),(250,440)); out['cloud']=keep(rest&top,60); out['bolts']=keep(rest&poly((380,850),(860,850),(930,1254),(330,1254)),60); out['aura']=keep(rest&~top&~out['bolts'],12)
    if n=='voi':
        w=poly((70,10),(180,55),(330,65),(420,130),(510,60),(620,70),(690,0),(730,0),(728,95),(672,170),(560,205),(445,215),(430,245),(450,305),(500,350),(485,305),(535,325),(555,395),(700,470),(840,555),(950,645),(1070,740),(1135,830),(1145,925),(1100,965),(1000,1050),(870,1070),(800,990),(720,1010),(640,960),(600,900),(470,890),(395,820),(335,700),(300,685),(140,590),(35,470),(55,440),(250,478),(300,500),(280,400),(340,265),(395,215),(360,222),(230,192),(130,150),(80,80))
        d=keep(solid(lit&w,2,500)&w,300); out['whale']=d
        sea=poly((0,560),(150,580),(270,700),(270,860),(480,900),(600,880),(720,1000),(1000,1050),(1100,960),(1130,800),(1254,640),(1254,1254),(0,1254)); r=solid(lit&~d&sea,1,60)&~d&~poly((1040,560),(1254,560),(1254,640),(1190,700),(1190,830),(1120,960),(1080,900)); out['wave']=keep(r,60)
        rest=lit&~grow(d,3)&~grow(out['wave'],2)&~poly((690,340),(1254,760),(1254,900),(1100,900),(660,480)); out['aura']=keep(rest&(np.mgrid[:N,:N][0]<200),5)
    if n=='dam':
        f=poly((0,1254),(0,1060),(15,840),(110,805),(180,760),(165,670),(265,610),(350,640),(355,560),(320,480),(318,315),(435,265),(450,170),(530,80),(690,80),(742,118),(800,85),(900,95),(945,165),(1020,150),(1100,260),(1200,310),(1212,430),(1150,600),(1050,680),(1000,775),(880,812),(800,850),(745,880),(780,960),(720,1010),(700,1040),(765,1060),(765,1150),(690,1215),(620,1254))
        d=keep(solid(lit&f,4,9999)&f,300); out['fist']=d
        lab,s=label(lit&~d); b=poly((430,0),(1254,0),(1254,700),(1120,700),(1050,650),(1150,400),(900,130),(560,120)); out['burst']=keep(lit&b&~d,150); out['aura']=lit&~d&~out['burst']
    if n=='sao':
        lab,s=label(lit); d=solid(lab==np.argmax(s),1,200); out['nova']=d; out['aura']=lit&~d
        r=((np.mgrid[:N,:N][0]*3.92-600)**2+(np.mgrid[:N,:N][1]*3.92-645)**2)**.5<165; core=(a[...,0]>235)&(a[...,1]>190)&r; out['core']=keep(solid(core,1,60),200)
    if n=='kiem':
        g=poly((560,0),(690,0),(700,80),(850,140),(850,235),(765,215),(700,140),(665,110),(665,200),(690,240),(800,245),(790,275),(930,230),(925,300),(880,350),(780,385),(725,370),(700,700),(690,900),(670,1010),(628,1115),(582,1010),(565,900),(550,700),(530,370),(470,385),(330,290),(328,230),(460,275),(455,245),(570,245),(590,190))
        d=keep(solid(lit&g,2,400)&g,300); out['great']=d
        st=(((np.mgrid[:N,:N][0]*3.92-1142)/118)**2+((np.mgrid[:N,:N][1]*3.92-625)/285)**2)<1; star=lit&st&(np.mgrid[:N,:N][0]*3.92>1035); lab,s=label(star); out['star']=lab==np.argmax(s)
        gold=lit&~d; lab,s=label(gold); wind=np.zeros_like(lit)
        for j in range(1,len(s)):     # vệt gió và vầng sáng: không có màu thép
            m=lab==j; c=a[m].astype(int); steel=((c[:,2]>c[:,0]-10)&(c.max(1)>110)).mean()
            if s[j]>=25 and steel<.04 and not (m&out['star']).any(): 
                ys,xs=np.nonzero(m)
                if s[j]>90 or max(np.ptp(ys),np.ptp(xs))>22: wind|=m
        out['aura']=wind
        out['swords']=[(m,c) for m in [lab==j for j in range(1,len(s)) if 14<=s[j]] if not (m&(wind|out['star'])).any() for c in [a[m].astype(int)]]
    return a,out

def small_sword(size=88):   # thanh kiếm nhỏ: xoay ngang, mũi về bên phải
    im=Image.open(os.path.join(FROM,'kiem.png')).convert('RGB'); a=np.asarray(im).astype(int)
    mask=Image.new('L',im.size); ImageDraw.Draw(mask).polygon([(8,360),(30,250),(75,250),(80,320),(138,340),(136,378),(110,390),(180,590),(155,590),(55,398),(10,398)],fill=255)
    m=np.asarray(mask)>0; lit=(a.max(2)>62)&m; rgba=np.dstack([a,np.where(lit,255,0)]).astype('uint8')
    ys,xs=np.nonzero(lit); cx,cy=xs.mean(),ys.mean(); u=np.linalg.svd(np.stack([xs-cx,ys-cy]).astype(float)[:,::9],full_matrices=False)[0][:,0]; u=u if u[1]>0 else -u
    along=(xs-cx)*u[0]+(ys-cy)*u[1]; lo,hi=along.min(),along.max(); step=(hi-lo)/size; tall=34; out=np.zeros((tall+2,size+2,4),'uint8')
    for j in range(tall):
        for i in range(size):
            p,q=lo+(i+.5)*step,(j+.5-tall/2)*step; x,y=int(cx+u[0]*p-u[1]*q),int(cy+u[1]*p+u[0]*q)
            if 0<=x<1254 and 0<=y<1254: out[j+1,i+1]=rgba[y,x]
    m=out[...,3]>0; out[grow(m,1)&~m]=(12,10,26,255); keepers=np.nonzero(out[...,3].any(1))[0]; return out[keepers[0]:keepers[-1]+1]
def places(list_):   # chỗ đứng của từng thanh kiếm nhỏ trong tranh: x, y, góc (độ), dài; đơn vị là nửa ô
    rows=[]
    for m,c in list_:
        ys,xs=np.nonzero(m); gold=c[:,0]>c[:,2]+40; steel=~gold
        if gold.sum()<4 or steel.sum()<4: continue
        dx,dy=xs[steel].mean()-xs[gold].mean(),ys[steel].mean()-ys[gold].mean(); long=np.hypot(np.ptp(xs)+1,np.ptp(ys)+1)
        if dy<=0 or long<9 or long>100: continue
        rows.append([round(float(xs.min()+xs.max())/4,1),round(float(ys.min()+ys.max())/4,1),round(float(np.degrees(np.arctan2(np.ptp(ys),np.ptp(xs) if dx>0 else -np.ptp(xs))))),round(float(long)/2)])
    return sorted(rows,key=lambda r:-r[3])
def pack(name,parts):    # xếp các lớp vào một tấm, trả về [x, y, rộng, cao, lệch x, lệch y]
    W=512; x=y=row=0; cuts={}; put=[]
    for key,(im,ox,oy) in sorted(parts.items(),key=lambda p:-p[1][0].shape[0]):
        h,w=im.shape[:2]
        if x+w>W: x,y,row=0,y+row+1,0
        put.append((im,x,y)); cuts[key]=[x,y,w,h,ox,oy]; x+=w+1; row=max(row,h)
    sheet=np.zeros((y+row,W,4),'uint8')
    for im,x,y in put: sheet[y:y+im.shape[0],x:x+im.shape[1]]=im
    on=sheet[...,3]>0; q=Image.fromarray(sheet[on][None,:,:3]).quantize(95,dither=0); idx=np.zeros(on.shape,'uint8'); idx[on]=np.asarray(q)[0]+1
    im=Image.fromarray(idx,'P'); im.putpalette([0,0,0]+q.getpalette()[:95*3]); path=os.path.join(ROOT,'art',name+'.png'); im.save(path,transparency=0,optimize=True); return cuts,sheet.shape,os.path.getsize(path)
if __name__=='__main__':
    os.makedirs(os.path.join(ROOT,'art'),exist_ok=True); art={}; swords=[]
    for n,name in [('rong','dragon'),('bang','eagle'),('voi','whale'),('dam','fist'),('sao','nova'),('kiem','myriad')]:
        a,out=run(n); parts={}
        if n=='kiem': swords=places(out.pop('swords')); parts['sword']=(small_sword(),0,0)
        for key,m in out.items():
            ys,xs=np.nonzero(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; parts[key]=(np.dstack([a,np.where(m,255,0)]).astype('uint8')[y0:y1,x0:x1],int(x0),int(y0))
        art[name],shape,size=pack(name,parts); print(name,shape[:2],size//1024,'KB',list(parts))
        if len(sys.argv)>1: Image.open(os.path.join(ROOT,'art',name+'.png')).convert('RGBA').save(os.path.join(sys.argv[1],'tam-'+name+'.png'))
    print(len(swords),'swords')
    text='// Do docs/ve-ky-nang.py ghi ra, đừng sửa tay.\n// Mỗi lớp: [x, y, rộng, cao trong tấm art/<tên>.png, rồi lệch x, lệch y so với góc bức tranh 320 ô].\nexport const ART = {\n'+''.join(f"  {k}: {{ {', '.join(f'{q}: {v}' for q,v in c.items())} }},\n" for k,c in art.items())+'};\n// Các thanh kiếm nhỏ của Vạn Kiếm Quy Tông: x, y, góc (độ), chiều dài, trong bức tranh 160 ô.\nexport const SWORDS = '+str(swords).replace('.0,',',')+';\n'
    open(os.path.join(ROOT,'js','skill-art.js'),'w',encoding='utf-8',newline='\n').write(text)
