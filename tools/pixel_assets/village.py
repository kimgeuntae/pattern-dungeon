"""Build original village sprites. Run from project root with Pillow installed."""
from PIL import Image
from pixkit import Pix

# Player rows follow CLS, villagers follow NPCS.
styles = [
    ('steel','hairB','red'), ('purple','hairP','gold'), ('green','gold','red'),
    ('purple','hairK','red'), ('teal','skin','gold'), ('leather','fire','lime'),
    ('leather','fire','steel'), ('blue','bone','gold'), ('steel','hairB','blue'),
    ('red','hairB','cream'), ('purple','ice','gold'), ('purple','black','gold')
]

def frame(i, direction, f):
    cloth,hair,trim=styles[i]
    p=Pix(40,48)
    oval,box,line=p.ellipse,p.rect,p.line
    side=direction==1
    back=direction==2
    swing=[0,5,4,0,-4,-5,-4,0,4][f]
    dy=[0,0,0,-1,-1,0,0,-1,-1][f]
    y=17+dy
    if i in (0,1,2,3,7,8,11):
        p.poly([(14,22),(26,22),(27,37),(8 if side else 12,37)],trim if i in (0,8) else cloth)
    # Opposing heel strikes, lifted trailing foot and passing position.
    for sign in (-1,1):
        lift=[0,0,1,3,2,0,0,0,0][f if sign==1 or not f else 1+(f+3)%8]
        x=20+sign*(swing if side and f else 4)
        foot=41-lift+(0 if side else sign*swing//3)
        line(20+sign*3,31+dy,x,foot-1,'black',w=5,shade=True)
        box(x-2,foot-3,5,4,'leather')
        box(x-2,foot,7 if side else 6,3,'leather')
        line(x-2,foot+2,x+3,foot+2,'ink')
        line(x-2,foot-2,x+1,foot-2,'gold',2)
    oval(20,y+11,7,8,cloth)
    box(13,y+14,15,3,'leather')
    box(19,y+14,4,3,'gold')
    if i==9:box(16,y+10,9,10,'cream')
    for sign in (-1,1):
        sx=20+sign*(3 if side else 7)
        x=sx-sign*swing if side else sx+sign
        h=y+15-abs(swing)//3+(0 if side else sign*swing//3)
        line(sx,y+9,x,h,cloth,w=5,shade=True)
        oval(x,h,2.6,2.6,'skin')
        oval(sx,y+9,3.4,3.2,cloth)
    oval(20,y+6,8,3,trim)
    oval(20,y-2,10,10,hair)
    if not back:
        cx=23 if side else 20
        oval(cx,y,8,7,'black' if i==11 else 'skin')
        for x in ([26] if side else [16,24]):
            box(x-1,y-1,3,4,'ink',0,False)
            p.px(x,y-1,'eyeY' if i==11 else 'white')
            if i!=11:p.px(x-1,y+3,'blush')
            if i==10:line(x-3,y+2,x+3,y+2,'gold',2)
        if i in (6,7,4):
            oval(cx,y+6,7,5,'hairK' if i==4 else hair)
            line(cx-1,y+4,cx+1,y+4,'ink')
        elif i!=11:
            line(cx,y+4,cx+1,y+4,'mouth')
        if i!=4:
            for x in (13,17,21):oval(x,y-6,3,3,hair)
    if i in (0,8):
        oval(20,y-7,11,6,'steel')
        box(9,y-6,23,3,'steel',2)
        oval(18,y-13,6,2.6,trim)
        oval(12,y-11,4,3,trim)
        box(19,y-7,3,5,'gold')
    elif i in (1,2):
        p.poly([(10,y-6),(16,y-16),(28,y-11),(30,y-5)],cloth)
        oval(20,y-6,16,3,cloth)
        line(13,y-8,26,y-8,'gold',2)
        if i==2:line(14,y-7,8,y-14,'red',3,3)
    elif i in (3,11):
        oval(20,y-8,10,5,cloth)
        for x in (11,30):oval(x,y-2,2,7,cloth)
        if i==3 and not back:box(cx-7,y+3,15,4,'red')
    elif i==5:
        for x in (15,25):
            oval(x,y-7,5,4,'gold')
            oval(x,y-7,3,3,'ice')
    elif i==4:
        for j in range(5):oval(12+j*4,y+8+(2-abs(j-2)),2,2,'teal')
    elif i==9:oval(15,y-11,6,4,hair)
    elif i in (7,10):line(12,y-7,28,y-7,'gold',2,2)
    if i in (6,7,8):
        line(31,43,33,16,'wood',2,2)
        if i==6:box(28,14,10,7,'steel')
        if i==7:oval(33,15,3,3,'gold')
        if i==8:p.poly([(30,17),(33,7),(36,17)],'steel')
    if i==10:box(19,27,11,8,'blue',2)
    if i==11:oval(27,29,4,4,'gold')
    p.contours()
    return p.image()

atlas=Image.new('RGBA',(360,48*19))
for i in range(6):
    for direction in range(3):
        for f in range(9):
            atlas.paste(frame(i,direction,f),(40*f,48*(3*i+direction)))
    atlas.paste(frame(i+6,0,0),(40*i,48*18))
atlas.save('assets/walk.png',optimize=True)


# Interactive props not already in the background.
props=Image.new('RGBA',(6*48,48))
for i in range(6):
    p=Pix(48,48)
    box,oval,line=p.rect,p.ellipse,p.line
    if i==0:
        for x in (13,33):box(x,15,4,28,'wood')
        box(5,10,38,24,'leather')
        box(7,12,34,19,'wood')
        for x in (10,23):
            box(x,15,11,12,'cream')
            for y in (19,22):line(x+2,y,x+7,y,'brown')
        box(3,8,42,4,'red')
    if i==1:
        oval(24,36,18,8,'stone')
        oval(24,31,18,8,'bone')
        oval(24,31,14,5,'blue')
        for x in (10,36):box(x,12,3,20,'wood')
        p.poly([(3,16),(12,5),(36,5),(45,16)],'red')
        box(4,16,41,3,'wood')
        box(21,20,7,8,'leather')
    if i==2:
        box(6,37,36,6,'stone')
        box(10,31,28,6,'bone')
        box(14,24,20,8,'stone')
        p.poly([(24,4),(33,16),(24,28),(15,16)],'purple')
        line(24,7,18,16,'cream',3,2)
    if i==3:
        box(6,21,36,20,'leather')
        box(6,16,36,12,'wood')
        for x in (8,35):box(x,16,4,25,'gold')
        box(6,27,36,3,'gold')
        box(21,26,7,9,'gold')
        box(24,28,2,4,'ink')
    if i==4:
        box(22,18,5,24,'black')
        box(19,40,11,4,'steel')
        box(16,7,16,16,'leather')
        box(18,9,12,12,'gold')
        box(21,11,6,9,'cream')
        p.poly([(13,7),(24,1),(35,7)],'steel')
    if i==5:
        box(22,15,5,28,'wood')
        p.poly([(5,11),(33,11),(42,18),(33,25),(5,25)],'wood')
        line(14,18,31,18,'cream',3,2)
        for y in (14,22):line(26,y,31,18,'cream',3,2)
    p.contours()
    props.paste(p.image(),(48*i,0))
props.save('assets/props.png',optimize=True)
