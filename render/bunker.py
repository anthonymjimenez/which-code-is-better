# blender -b -P render/bunker.py && python3 render/stage_pack.py img/rooms/bunker
# The wall unit over the bed will fold down into the operations desk on the return visit.
import os, sys, math, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rooms import (HERE, fresh, studio, shell, box, cyl, ball, cone, mat, paint, dark, chrome, words,
                   FRONT, light, side_table, plate, vent, door, pipe, shelf, book, rocket, setup, spot, project)
import stagepass

def cabin():
    shell('#455364', '#493938')
    sand, rim, wood = paint('#e1cfac'), paint('#26303d'), mat('#ad6544', noise=.28)
    amber = mat('#ffac59', emit=3)
    pipe(3.93, -6, 6)
    for x in [-5.4, -1.13, 2.25, 4.96]:
        box(x, 2.99, 2.1, .16,.17,4.2,rim)
    # Recessed bunk, overhead joinery and foldaway worktop
    x = -2.58
    for dx in [-1.54,1.54]:
        box(x+dx,2.13,1.35,.17,1.73,2.63,sand)
    box(x,2.14,2.6,3.25,1.76,.17,sand)
    box(x,2.13,2.49,2.68,.09,.05,amber)
    box(x,2.84,1.52,2.97,.16,1.89,wood)
    box(x,2.72,1.75,2.61,.14,1.14,rim)
    box(x,2.63,1.75,2.5,.08,1.03,paint('#5d8490'))
    box(x,2.55,2.12,.49,.08,.072,chrome())
    plate(x,1.61,'FOLD DOWN',w=.78,h=.18,y=2.56)
    box(x,2.06,.31,3,1.59,.58,wood)
    for dx in [-.72,.72]:
        box(x+dx,1.245,.33,1.36,.06,.4,sand)
        box(x+dx,1.203,.375,.32,.045,.052,dark())
    box(x,2.06,.68,2.95,1.55,.27,mat('#f6d8a6',noise=.4),r=.12)
    box(x-1.03,2.1,.902,.66,1.11,.19,mat('#fff0dd',noise=.25),r=.09)
    box(x+.35,1.98,.827,2.16,1.56,.24,mat('#bb4c29',noise=.6),r=.11)
    for dx in [.76,.88,1.0]:
        box(x+dx,1.98,.947,.066,1.36,.009,sand,r=.003)
    for dx in [-.145,.145]:
        box(-3.36+dx,.86,.068,.26,.45,.11,paint('#a74d27'),r=.05)
        box(-3.36+dx,.94,.156,.265,.24,.14,wood)
    for i in range(6): book(-3.77+i*.14,1.46,2.69,['#c88649','#40757c','#daae62'][i%3],.38+i*.021)
    rocket(-2.66,1.46,2.7,.87)
    plate(-1.85,2.993,'B-07',.8,.34,y=1.52)
    # Panoramic window, layered hills and low sun
    box(.52,3,2.4,3.12,.21,2.13,sand,r=.1)
    box(.52,2.88,2.4,2.93,.18,1.96,rim,r=.09)
    box(.52,2.78,2.4,2.74,.1,1.78,mat('#ffb483',emit=1.15),r=.05)
    ball(1.18,2.71,2.73,.24,mat('#ffe0ae',emit=4),sy=.07)
    for xx,zz,width,height,col,yy in [(-.33,2,.5,.32,'#db8053',2.69),(.92,1.92,.96,.31,'#ca6044',2.65),(.02,1.81,.85,.31,'#9e442d',2.61),(1.30,1.8,.58,.22,'#8c3125',2.57)]:
        ball(xx,yy,zz,1,mat(col,emit=.75),sx=width,sy=.035,sz=height)
    box(.52,2.56,1.66,2.75,.085,.32,mat('#883722',emit=.75))
    box(.52,2.61,1.42,3.15,.51,.11,wood)
    for dx in [-.86,1.9]: box(dx,2.6,2.39,.09,.35,1.91,rim)
    for i in range(3): box(.52,2.55,3.35-i*.068,2.96,.06,.058,wood,r=.01)
    light(.42,2.25,2.75,'#ff9a52',186,2.5)
    # Bedside phone, brass lamp, vent, plant and rug
    side_table(-.52,1.94,.8,.68,.74)
    cyl(-.66,2.09,.75,.12,.05,chrome())
    cyl(-.66,2.09,.94,.03,.4,chrome())
    cone(-.66,2.09,1.17,.205,.125,.22,amber)
    box(-.35,1.79,.745,.28,.39,.06,dark(),r=.03)
    box(-.35,1.79,.779,.216,.276,.012,mat('#5aece4',emit=2))
    vent(.76,.82,.96,.55)
    cyl(1.81,2.1,.24,.25,.46,wood)
    for i in range(8):
        a=i*math.pi/4
        ball(1.81+.18*math.sin(a),2.1+.18*math.cos(a),.67,.13,paint('#527f58'),sy=.64,sz=2.5,rot=(-.67*math.cos(a),.67*math.sin(a),0))
    for i,(r,c) in enumerate([(1.72,'#163645'),(1.63,'#c58a5a'),(1.59,'#27566a'),(1.52,'#bb8550'),(1.48,'#25475b')]):
        cyl(-.83,-.43,.011+.004*i,r,.006,mat(c,noise=.6),r=.002)
    door(3.43,'CODEBASE','#b74e29')
    box(2.48,2.9,1.24,.22,.22,.36,dark())
    box(2.48,2.77,1.3,.144,.04,.105,mat('#78ffdf',emit=3))
    vent(3.42,3.31,1.4,.45)
    for x in [-4.87,4.64]:
        box(x,2.74,1.55,.6,.54,3,rim)
        for z in [.59,1.54,2.49]:
            box(x,2.406,z,.59,.16,.89,paint('#7b898a'))
            box(x,2.29,z,.24,.06,.11,dark())
    spot('panel',-2.58,2.6,1.75)
    spot('mars',.52,2.58,2.4)
    spot('phone',-.35,1.79,.78)

out = os.path.join(HERE,'..','img')
fresh()
studio()
cabin()
setup(32,1600,900,os.path.join(out,'rooms','bunker.jpg'))
bpy.ops.render.render(write_still=True)
print(project(),flush=True)
stagepass.render_stage('bunker',out,1280,12,{},setup)
