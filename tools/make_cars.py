# Turns a downloaded car model (.glb) into the small file the game loads. Run with Blender, no other packages:
#   Blender -b --factory-startup -P tools/make_cars.py -- <folder with the .glb files> public/cars [camry07 corolla van accord18]
# Each part gets one of the car shader's kinds (src/cars.js): 1 tyre, 2 rim, 3 matt black, 4 paint, 7 chrome, 12 glass, 13 lamp. None = left out.
# Output: header length, JSON header, then per level of detail: positions int16, normals int8, part uint8 (and uv uint16), indices uint16/32.
import bpy,sys,json,struct,gzip,math,os
import numpy as np
a=sys.argv[sys.argv.index('--')+1:];SRC,OUT=a[0],a[1];ONLY=a[2:]
RED=0x8e0b0b;WHITE=0xffffff
def camry(o,m):
    return{'BODY_PAINT':(4,WHITE,.8),'FrontColor':None,'black_matt':(3,0x0c0c0d,.6),'chrome':(7,0xd3d7da,.6),'glass_lamp_projector':(13,WHITE,1),'light_reflector':(7,0xb9bec2,1),'light_signal_front':(13,0xe8641a,1),
     'glass_lamp_red':(13,RED,1),'glass_lamp_rear':(7,0xc9ced1,1),'glass_window':(12,WHITE,1),'light_fog':(13,WHITE,1),'rims':(2,0xb9bec2,.55),'steel1':(2,0x77797b,.5),'steel2':(2,0x55585a,.5),'tyre':(1,0x101011,.5)}.get(m)
def corolla(o,m):
    if 'interior' in o or 'furniture' in o or 'dashboard' in o or 'steering' in o or 'Cube' in o:return None
    if 'wheels' in o:return{'Material.011':(1,0x0d0d0e,.6),'tyre_side':(1,0x141415,.6),'main_paint':(2,0xb4b9bd,.6),'Material.013':(2,0x1c1d1f,.6)}.get(m)
    if 'windows' in o:return(12,WHITE,1)
    if 'frontlights' in o:return{'plastic1':(3,0x0b0c0d,.8),'main_paint':(7,0xc9ced1,.8),'Material.014':(13,0xe8641a,1)}.get(m)
    return{'main_paint.001':(4,WHITE,.9),'main_paint':(7,0xd3d7da,.8),'plastic1':(3,0x0c0c0d,.8),'Material.005':(13,RED,1),'Material.003':(7,0xc9ced1,1),'klosz':(7,0x5a6064,1),'invisible_dark':(3,0x070707,.5),'miror':(7,0x9fb0ba,1)}.get(m)
def hiace(o,m):
    return{'rubber':(1,0x101011,1),'wheel':(2,0x55595c,1),'hubcaps':(2,0xb4b9bd,.55),'base':(4,WHITE,1),'secondary':(3,0x0c0c0d,1),'bottom_black':(3,0x101112,1),'BADGE_CHROME':(7,0xd3d7da,.45),'window':(12,WHITE,1),'chrome':(7,0xc9ced1,.7),
     'headlight':(13,WHITE,1),'indicator_light':(13,0xe8641a,.4),'third_brake_light_glass':(13,RED,1),'tail_light_glass':(13,RED,1),'tail_light_glass_white':(7,0xd9dde0,1),'reverse_lights':None,'brake_lights':None}.get(m)
BLK=(3,0x0b0c0d,.6);CHR=(7,0xcfd4d8,.6);AMB=(13,0xe8641a,1);WIN=(12,WHITE,1);HI='hi' # HI: glass above the belt only, a lens below it is left out
def hilux(o,m): # 'material' is the back side of every face, so it is left out
    return{'pretozin__spec_1':BLK,'material_3':BLK,'material_4':BLK,'Matte__FFCCCCCC1':CHR,'Matte__FFCCCC1':CHR,'oie__prim_env_1':(4,WHITE,1),'Bridstone':(1,0x101011,.6),'Vehicle_Exterior_mm_wheel1':(2,0xb4b9bd,.6),'0131_Silver':(2,0x8d9296,.5),
     'Vehicle_Exterior_mm_rotor1':(2,0x55585a,1),'pretozin__prim_1':WIN,'Color_002':CHR,'Matte__2':(13,RED,1),'material_0':(13,WHITE,1),'Matte__FFFF1':AMB,'Color_C02':AMB}.get(m)
def cruiser(o,m):
    return{'TMI_1350010001_044':(4,WHITE,1),'TMI_Exhaust_030':'tex','rimMI_ChangeA_Rim_002':(2,0xb4b9bd,.5),'TMI_Suspension_B1':'tyre','TMI_Suspension_002':(3,0x0b0c0d,.4),'TMI_Light_011':'tex','TMI_Glass_011':HI,'phong1':(13,RED,1),'Mirror':(7,0x9fb0ba,1),'TMI_Logo_007':CHR,'TMI_Change_Brake_002':(2,0x55585a,.3)}.get(m)
def range_(o,m):
    return{'Carro_Roda':(2,0xb4b9bd,.4),'Carro_Metal_Preto':(3,0x0b0c0d,1),'Carro_Metal_Preto_1':(3,0x0b0c0d,.6),'Carro_Cromado':(7,0x9ba1a6,.6),'Carro_Plastico':BLK,'Carro_Plastico_1':BLK,'Carro_Pintura':(4,WHITE,1.2),'Carro_Vidros':HI,'Carro_Vidros_1':HI,'Carro_Pneu':(1,0x101011,.7),'Carro_Refletor_Farol':(13,WHITE,.6),'Carro_Metal_Vermelho':(13,RED,1),'Carro_logo':(7,0xcfd4d8,1)}.get(m)
def prado(o,m):
    return{'Car_paint':(4,WHITE,1.2),'Car_Rims_color':(2,0x9da2a6,.5),'Car_Chrome_int':CHR,'Car_tires':(1,0x101011,.5),'Car_plastic_black_01':BLK,'Car_chrome':CHR,'car_body_all_black':BLK,'silver':(2,0x55585a,.4),'Architectural_Glass':HI,'Car_Glass_all':HI,'Car_Black_glossy':BLK,'Car_Back_glass':(13,RED,1),'black_alpha':BLK,'Silver':(2,0x9da2a6,.5),'Agnus_logo':CHR,'o_glass':AMB,'orange':AMB}.get(m)
def gwagon(o,m):return 'pal'
def palette(o,p,q,uv,L): # flat colours from a palette picture, no materials
    c=texels(o,uv);T=p.reshape(-1,3,3).mean(1);h=T[:,1];red=(c[:,0]>.6)&(c[:,1]<.3);wh=c.min(1)>.9;gr=(c[:,0]>.3)&(c[:,0]<.7)
    if 'wheel' in o.name:return[(np.ones(len(c),bool)&~gr&~wh,(1,0x101011,1)),(gr|wh,(2,0x9da2a6,1))]
    if 'caliper' in o.name:return[(red,(2,0x8a1010,1))]
    blk=~red&~wh;win=blk&(h>1.16)&(h<1.86)&(np.abs(T[:,2])<2.25);return[(red,(4,WHITE,1)),(win,WIN),(blk&~win,(3,0x0b0c0d,1)),(wh&(h>.72),(13,WHITE,1)),(wh&(h<=.72),(7,0xcfd4d8,1))]
TYR=(1,0x101011,.6);RIM=(2,0xb4b9bd,.5);RIMD=(2,0x55585a,.3);PNT=(4,WHITE,1.2);LMP=(13,WHITE,1);LRED=(13,RED,1);DIM=(7,0x8d9296,.6)
# 'mix': sorted by the texture's colour and by where it is (see mix)
def golf(o,m):return{'Extra20071Mtl':'mix','Extra20051Mtl':'whl','Extra20041Mtl':'mix','Extra21Mtl':HI,'Extra20091Mtl':'mix','Extra20131Mtl':'mix','Extra20161Mtl':BLK,'Extra20111Mtl':HI,'Extra20141Mtl':'mix'}.get(m)
def p406(o,m):return{'Body1Mtl':'mix','RlWheel1Mtl':'mix','Glass1Mtl':HI}.get(m)
def rx(o,m):return{'Tire.002':TYR,'Chrome1.002':CHR,'Paint.002':PNT,'Rims.002':RIM,'BlackMatt.002':BLK,'Glass.005':HI,'Chrome2.002':CHR,'BlackGloss.002':BLK,'fara.002':LMP,'fara.DALNIY':LMP,'RedGlass.002':LRED,'sag.002':DIM,'cep.002':DIM,'tormoz.002':LRED,'HeadlightGlass.002':HI}.get(m)
def accord07(o,m):return{'car_paint':PNT,'Rubber':'rub','Rubber.001':BLK,'Material.004':RIM,'chrome':CHR,'mirror_chrome':CHR,'glass':HI,'taillight':LRED,'Tailight_white':DIM,'mirror':DIM,'Material.005':RIMD,'Material.003':AMB}.get(m)
def benz(o,m):
    b=m.split('.')[0]
    if b in('gum','wheel1'):return TYR
    if b in('M_0133_Gray','M_0131_Silver'):return'whl'
    if b in('M_0134_DimGray',):return RIMD
    return{'Body_Color':PNT,'M_0136_Charcoal':BLK,'Chrome_02':CHR,'Translucent_Glass_Gray':HI,'Taillight_Glass':LRED,'Color_A06':LRED,'M_0021_DarkRed':LRED,'M_0135_DarkGray':BLK,'Turn_Signal_Reflector':DIM,'M_0132_LightGray':DIM,'M_0137_Black':BLK,'Grills':BLK,'Gar_gum1':BLK,'Material.004':DIM,'Material.002':DIM,'Projector_Lights':LMP,'Gar_chr1':CHR,'grille':BLK}.get(m)
def merc(o,m):return{'body_color':PNT,'chrome':CHR,'black_plastic_matt':BLK,'tail_light_red_2':LRED,'black_plastic_gloss':BLK,'rims':RIM,'brake_disc':RIMD,'tyre':TYR,'light':DIM,'light_projector':LMP,'tail_light_red_1':LRED,'glass_window':HI,'logo':CHR}.get(m)
def x5(o,m):return{'body_color':PNT,'black_plastic_matt':BLK,'rims___metal':'whl1','Chrome':CHR,'black_plastic_gloss':BLK,'tail_light_red_1':LRED,'lamp_glass_red':LRED,'glass_window':HI,'light_Angel_Eyes':LMP,'rubber_trim':BLK,'Tires':TYR,'brake_disc':RIMD,'light':DIM,'light_signal':AMB,'silver_aluminium':DIM,'logo':CHR,'light_projector':DIM}.get(m)
def bmw3(o,m):return{'velg':RIM,'material_0':PNT,'Material.006':CHR,'Material.001':'rub','Material.004':BLK,'glass':HI,'Material.002':'lens','Material.005':CHR}.get(m)
def glc(o,m):return{'BlackTrims1':BLK,'ChromeTrims':CHR,'Graphite_Gray_Metallic':PNT,'Rims2':RIM,'Rims1':RIM,'HeadLightsBase':DIM,'DRLs':'lens','Grille2':CHR,'WindowsTrims1':BLK,'Red1':LRED,'DarkRed':LRED,'Tires':TYR,'Reflectors':DIM,'Windows':HI,'BrakeLightsGlass':LRED,'Black1':BLK,'UnderCarrier':BLK,'Mirrors':DIM,'BrakeRotors1':RIMD,'RedChrome1':LRED,'Exhausts1':DIM}.get(m.replace('M_2020_Mercedes_Benz_GLC300_',''))
def indexed(o,m):return{'Index_0_1':'mix','Paint_Color':PNT,'Index_0_2':HI,'Index_0_2_SS':HI}.get(m) # Index_0_2_SS is the lens
def sportage(o,m):return{'ethihad_gold':PNT,'balck__Rubber':BLK,'Zchrome_matte_DARK':RIMD,'chrome_shiny':CHR,'Zchrome_matte1':'whl','Plastic_Black_shiny':BLK,'Wheel':TYR,'Body_1':BLK,'Translucent_Glass_Gray':LRED,'window_glass':HI,'lamp__car':DIM,'boot_ok':BLK,'Body_4':BLK,'DoorFrRigh_6':DIM}.get(m)
def urus(o,m):
    if 'matt_black' in o:return BLK
    return{'wheellight':'mix','body':'mix','glass':HI}.get(m)
def ghost(o,m):return{'primary_paint_shad':PNT,'secondary_paint_shad':PNT,'ext_chrome_shad':CHR,'rim_shad':RIM,'ext_matte_shad':BLK,'ext_gloss_shad':BLK,'hdlight_inner_chrome_shad':DIM,'light_glass_shad':LMP,'brake_light_glass_shad':LRED,'tailight_red_strip_shad':LRED,'ext_light_shad':LRED,'wheel_rubber_shad':TYR,'windshield_shad1':HI,'mirror_glass_shad':DIM,'brake_shad':RIMD,'small_light_shad':DIM}.get(m)
def sienna(o,m):return{'Paintts':PNT,'Rims':RIM,'Tires':TYR,'Windows':WIN,'Tail_ligjt':LRED,'Meshessienna351Mtl':LRED,'Head_light_2':LMP,'Head_light':DIM,'Griil':CHR,'Logo':CHR,'Blinker_r':'amb','Blinker_l':'amb','Meshessiennabody91Mtl':DIM,'Meshessiennabody11Mtl':BLK,'Mirror':DIM,'Mirror_Color':PNT,'Meshessiennabody242Mtl':BLK,'Meshessienna1091Mtl':LRED,'Reverse':DIM,'Nuts':RIM}.get(m.rsplit('.',1)[0])
def es(o,m):return{'lowtire':TYR,'lowcarpaint':PNT,'lowplasticBB':BLK,'lowmetal_def':'whl1','lowchrome':CHR,'lowrimBright':(2,0xb4b9bd,1),'lowplasticGlossy':BLK,'lowchromeDark':DIM,'lowplasticblack':BLK,'lowglass_clear':HI,'lowglass_red':LRED,'lowglass_red_illum':LRED,'lowglass_red_bumpB':LRED,'lowglass_lens':DIM,'lowglass_darkB':HI,'lowglass_dark':HI,'lowreflect':DIM,'lowled':LMP,'lowblack':BLK,'lowglass_orange_bumpA':AMB,'lowgrey':BLK,'lowglass_bumpA':DIM,'lowchrome_brushed_brakedisc':RIMD}.get(m.split('2019_')[-1])
def crv(o,m):return{'black_matt2':BLK,'black_gloss':BLK,'body_color2':PNT,'chrome2':CHR,'light_red_1':LRED,'rims_4':(2,0x4a4d50,.5),'chrome_smoked':DIM,'tyre1':TYR,'glass_lamp_rear1':LRED,'glass_window5':WIN,'light1':'lens2','Color_A07':RIM,'steel4':RIMD,'FrontColor':PNT}.get(m)
def lambo(o,m):return{'CARBONE':BLK,'WheelMetalBlack':(2,0x2a2c2f,.5),'Chrome':DIM,'GlassRedLights':LRED,'CARROSSERIE':PNT,'Aluminum':DIM,'MetalDark':BLK,'WheelTireBump':TYR,'Undercarriage':BLK,'GLASS':WIN,'HdLightsLens':LMP,'LightEmissiveWhite':LMP,'Material.005':RIMD,'MetalExhaustTextured':DIM}.get(m)
def fire(o,m):return{'SvartMatt2':BLK,'FireTruck.001':PNT,'FireTruck':(3,0xd9b91c,1),'Siren':(5,0x15307c,1),'CarBlinker':AMB,'LyseBak':LRED,'LyseBak2':DIM,'Material':DIM,'GlasStrlkastareBrandbil':LMP,'LycktaFramSedan':LMP,'CarTructStrlkastare':LMP}.get(m if m.startswith('FireTruck')else m.split('.')[0],WIN if'nsterBil'in m else TYR if'ckSedan'in m else RIM if'lg2'in m else RIMD if'lg.004'in m else'whl2'if'lg.003'in m else BLK)
def mix(o,p,uv,C,s): # paint, trim, lamps, tyres and rims out of one texture. p is already in metres
    c=texels(o,uv);T=p.reshape(-1,3,3).mean(1);l=c.mean(1);sat=c.max(1)-c.min(1);wh=np.zeros(len(T),bool);red=(sat>.22)&(c[:,0]>c[:,1]*2.0)&(c[:,0]>c[:,2]*1.6);amb=(sat>.3)&(c[:,0]>c[:,2]*2)&~red
    wf,wr,R=C['wh'];r=np.minimum(np.hypot(T[:,1]-R,T[:,2]-wf),np.hypot(T[:,1]-R,T[:,2]-wr));wh=(r<R*1.04)&(np.abs(T[:,0])>C.get('wx',.56))
    if C.get('mixw')and o.data.materials[0].name not in C['mixw']:wh[:]=False
    ty=wh&(r>R*C.get('tr',.70));ty&=(l<C.get('td',9))|(r>R*.80);G=[(ty,TYR),(wh&~ty&(l>C.get('rl',.22)),RIM),(wh&~ty&(l<=C.get('rl',.22)),(2,0x1c1d1f,.4))];b=~wh
    end=np.abs(T[:,2])>1.45
    if C.get('vc'):gl=b&(l<.1)&(T[:,1]>C['belt'])&(T[:,2]<1.25)&(T[:,2]>C['gz']);pn=b&(sat>.4)&(c[:,0]<.7);lr=b&(sat>.6)&(c[:,0]>.8)&(T[:,2]<-1.2);w_=b&(l>.95)&(T[:,2]>1);return G+[(gl,WIN),(pn,PNT),(lr,LRED),(w_,LMP),(b&~gl&~pn&~lr&~w_&(l<.6),BLK),(b&~gl&~pn&~lr&~w_&(l>=.6),DIM)]
    if C.get('yel'):pn=b&(sat>.3)&(c[:,1]>c[:,0]*.5);red&=~pn;amb&=False
    elif 'pl' in C:
        pn=b&(l>C['pl'])&~red&~amb
        if 'trim' in C:pn|=b&~red&~amb&(np.abs(T[:,0])>.6)&(np.abs(T[:,2])<2.15)&(T[:,1]<C['trim']) # rubbing strips in the colour of the car: cut out triangle by triangle their edges come out torn
    else:pn=np.zeros(len(T),bool)
    red&=b&(T[:,2]<-1.2);amb&=b&end;rest=b&~pn&~red&~amb;dk=l<C.get('dk',.33);return G+[(pn,PNT),(red,LRED),(amb,AMB),(rest&dk,BLK),(rest&~dk,CHR if 'pl' not in C else BLK)]
# axes: game x (left), y (up), z (forward) out of Blender x, y, z
AX1=lambda p:np.stack([-p[:,1],p[:,2],-p[:,0]],1) # front at low x
CARS={
 'camry07':dict(f='2006_toyota_camry_24_g_limited',rule=camry,ax=lambda p:np.stack([-p[:,1],p[:,2],-p[:,0]],1),L=4.80,far=.13,py=.40,ry=.80),
 'corolla':dict(f='2014_toyota_corolla_e180_eu_with_interior',rule=corolla,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.64,far=.12,py=.435,ry=.745),
 'van':dict(f='low_poly_2013_toyota_hiace',rule=hiace,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.80,far=.22,py=.52,ry=.60),
 'hilux':dict(bulb=('Matte__1','Color_003','material_1'),br=.042,f='hilux',rule=hilux,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=5.33,far=.14,py=.62,ry=.50,cull=1,belt=1.17,rows=[.17,-.52]),
 'cruiser':dict(bo=.03,bulb=('TMI_Glass_Light_005',),br=.042,f='cruiser',rule=cruiser,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.98,far=.14,py=.56,ry=.98,cull=1,belt=1.17),
 'range':dict(bulb=('Carro_Vidros',),br=.042,f='range',rule=range_,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=5.05,far=.14,py=.56,ry=.86,cull=1,belt=1.12),
 'prado':dict(bo=.045,bulb=('Car_front_glass',),br=.042,f='prado',rule=prado,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.84,far=.14,py=.69,ry=.96,cull=1,tyres=1,belt=1.15),
 'gwagon':dict(f='gwagon',rule=gwagon,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.82,far=.35,py=.58,ry=.62,belt=1.16,glass=1),
 'golf':dict(st=(.94,1.02,1),top=1.52,lamp=(.38,.9,.54,.74,1.45),rlamp=(.50,.62,.86),rows=[-.02,-.80],f='golf',rule=golf,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.15,far=.16,py=.40,ry=.52,cull=1,tyres=1,belt=.98,near=25000,wh=(1.25,-1.26,.305),pl=.30,bulb=('Extra20111Mtl',)),
 'p406':dict(top=1.45,tt=.93,tx=.42,lamp=(.40,.9,.55,.78,1.7),f='p406',rule=p406,ax=AX1,L=4.60,far=.14,py=.42,ry=.60,cull=1,tyres=1,belt=.96,near=29000,wh=(1.36,-1.34,.31),pl=.42,trim=.66,td=.25,mixw=('RlWheel1Mtl',),bulb=('Glass1Mtl',)),
 'rx':dict(tt=1.12,tx=.30,f='rx',rule=rx,ax=AX1,L=4.77,far=.14,py=.50,ry=.95,cull=1,tyres=1,belt=1.10,near=20000,drop='Ch33|Icos',bulb=('HeadlightGlass.002',)),
 'accord07':dict(rows=[-.08,-.90],f='accord07',rule=accord07,ax=lambda p:np.stack([p[:,1],p[:,2],p[:,0]],1),L=4.80,far=.14,py=.42,ry=.86,cull=1,tyres=1,belt=.95,near=19000,bulb=('Material.006',)),
 'benz':dict(rows=[-.10,-.95],f='benz',rule=benz,ax=AX1,L=4.88,far=.14,py=.42,ry=.62,cull=1,tyres=1,belt=.98,near=20000,bulb=('Translucent_Glass_Gray',)),
 'ml':dict(f='ml',rule=merc,ax=AX1,L=4.80,far=.14,py=.50,ry=.80,cull=1,tyres=1,belt=1.13,near=20000,bulb=('lamp_glass',)),
 'glc':dict(f='glc',rule=glc,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.66,far=.14,py=.46,ry=.78,cull=1,tyres=1,belt=1.08,near=20000,bulb=('M_2020_Mercedes_Benz_GLC300_HeadLightsGlass',)),
 'x5':dict(pre=150000,f='x5',rule=x5,ax=AX1,L=4.85,far=.14,py=.48,ry=.92,cull=1,tyres=1,belt=1.10,near=23000,bulb=('lamp_glass_2',)),
 'bmw3':dict(rows=[-.10,-.86],f='bmw3',rule=bmw3,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.52,far=.20,py=.42,ry=.72,cull=1,tyres=1,belt=.94,near=16000),
 'camry18':dict(tt=1.01,tx=.30,rows=[-.10,-.95],f='camry18',rule=indexed,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.89,far=.14,py=.44,ry=.70,cull=1,tyres=1,belt=.96,near=20000,wh=(1.42,-1.41,.335),bulb=('Index_0_2_SS',)),
 'highlander':dict(tt=1.17,tx=.30,f='highlander',rule=indexed,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.95,far=.14,py=.50,ry=.90,cull=1,tyres=1,belt=1.10,near=20000,wh=(1.45,-1.40,.37),bulb=('Index_0_2_SS',)),
 'sportage':dict(top=1.69,f='sportage',rule=sportage,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.44,far=.16,py=.48,ry=.70,cull=1,tyres=1,belt=1.06,near=19000,bulb=('Glass_lights',)),
 'urus':dict(f='urus',rule=urus,ax=lambda p:np.stack([-p[:,0],p[:,2],p[:,1]],1),L=5.11,far=.14,py=.48,ry=.72,cull=1,tyres=1,belt=1.10,near=20000,wh=(1.53,-1.47,.39),yel=1,mixw=('wheellight',),tr=.74),
 'ghost':dict(rows=[-.15,-1.05],f='ghost',rule=ghost,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=5.40,far=.14,py=.46,ry=.76,cull=1,tyres=1,belt=1.06,near=20000,bulb=('light_glass_shad',)),
 'sienna':dict(f='sienna',rule=sienna,ax=lambda p:np.stack([-p[:,0],p[:,2],p[:,1]],1),L=5.09,far=.14,py=.48,ry=.80,cull=1,tyres=1,belt=1.06,near=20000,drop='$^',bulb=('Meshessienna541Mtl.004',)),
 'es':dict(pre=230000,rows=[-.05,-.92],f='es',rule=es,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.96,far=.14,py=.44,ry=.74,cull=1,tyres=1,belt=.96,near=23000),
 'crv':dict(f='crv',rule=crv,ax=lambda p:np.stack([p[:,1],p[:,2],p[:,0]],1),L=4.62,far=.14,py=.50,ry=.78,cull=1,tyres=1,belt=1.05,near=20000,bulb=('glass_lamp_1',)),
 'lambo':dict(rows=[.15],f='lambo',rule=lambo,ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.94,far=.14,py=.30,ry=.42,cull=1,tyres=1,belt=.70,near=21000),
 'ferrari':dict(rows=[.05],vc=1,R=.345,gz=-.95,f='ferrari',rule=lambda o,m:'mix',ax=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1),L=4.71,far=.14,py=.34,ry=.42,cull=1,tyres=1,belt=.80,near=21000,tr=.76),
 'fire':dict(f='fire',rule=fire,ax=AX1,L=7.5,far=.30,py=.60,ry=.62,cull=1,belt=1.0,near=14000,rows=[2.55,1.55],drop='$^'),
 'accord18':dict(f='2018_honda_accord',scan=1,ax=lambda p:np.stack([p[:,1],p[:,2],p[:,0]],1),L=4.88,far=.065,py=.44,ry=.74)}
def tris(o,ax):
    m=o.data;m.calc_loop_triangles();n=len(m.loop_triangles);li=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('loops',li)
    vi=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',vi);v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)
    N=np.empty(len(m.loops)*3,np.float32);m.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3);W=np.array(o.matrix_world);R=np.linalg.inv(W[:3,:3]).T
    p=ax((v@W[:3,:3].T+W[:3,3])[vi[li]]);q=ax((N@R.T)[li]);q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    uv=np.zeros((n*3,2),np.float32)
    if m.uv_layers:
        u=np.empty(len(m.loops)*2,np.float32);m.uv_layers.active.data.foreach_get('uv',u);uv=u.reshape(-1,2)[li]
    fn=np.cross(p[1::3]-p[0::3],p[2::3]-p[0::3]);bad=(fn*(q[0::3]+q[1::3]+q[2::3])).sum(1)<0 # face the way the normals do
    for k in(p,q,uv):t=k.reshape(n,3,-1);t[bad]=t[bad][:,[0,2,1]]
    return p,q,uv
def thin(p,q,uv,ratio,angle=40):
    if ratio>=.999 or len(p)<90:return p,q,uv
    n=len(p)//3;V,inv=np.unique(np.round(p*5e3).astype(np.int64),axis=0,return_inverse=True);inv=inv.reshape(-1,3);ok=(inv[:,0]!=inv[:,1])&(inv[:,1]!=inv[:,2])&(inv[:,0]!=inv[:,2]);F=inv[ok]
    m=bpy.data.meshes.new('t');m.from_pydata((V/5e3).tolist(),[],F.tolist());L=m.uv_layers.new(name='u');L.data.foreach_set('uv',uv.reshape(n,3,2)[ok].ravel()) if len(m.loops)==ok.sum()*3 else None
    o=bpy.data.objects.new('t',m);bpy.context.scene.collection.objects.link(o);d=o.modifiers.new('d','DECIMATE');d.ratio=ratio;d.use_collapse_triangulate=True
    e=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));e.polygons.foreach_set('use_smooth',[True]*len(e.polygons));e.set_sharp_from_angle(angle=math.radians(angle))
    t=bpy.data.objects.new('e',e);r=tris(t,lambda x:x);bpy.data.objects.remove(o);bpy.data.objects.remove(t)
    for g in(.012,.02,.03,.045,.065): # a model of many loose pieces does not thin out: merge points on a grid
        if len(r[0])/3<ratio*n*1.5+12:break
        p,q,uv=r;V=np.round(p/g).astype(np.int64);_,inv=np.unique(V,axis=0,return_inverse=True);inv=inv.ravel();k=np.bincount(inv);M=np.stack([np.bincount(inv,p[:,i])/k for i in range(3)],1);F=inv.reshape(-1,3);ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);_,u=np.unique(np.sort(F,1),axis=0,return_index=True);w=np.zeros(len(F),bool);w[u]=1;w=np.repeat(w&ok,3);r=(M[inv][w].astype(np.float32),q[w],uv[w])
    return r
def texels(o,uv): # the texture's colour in the middle of each triangle
    if o.data.color_attributes and not o.data.uv_layers: # painted by vertex
        m=o.data;m.calc_loop_triangles();n=len(m.loop_triangles);li=np.empty(n*3,np.int32);m.loop_triangles.foreach_get('loops',li);a=m.color_attributes[0];c=np.empty(len(a.data)*4,np.float32);a.data.foreach_get('color',c);return c.reshape(-1,4)[li[::3],:3]
    n=[n for n in o.data.materials[0].node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs['Base Color'];l=n.links[0].from_node
    while l.type!='TEX_IMAGE':l=[i.links[0].from_node for i in l.inputs if i.is_linked][0]
    im=l.image;w,h=im.size;A=np.empty(w*h*4,np.float32);im.pixels.foreach_get(A);A=A.reshape(h,w,4);c=uv.reshape(-1,3,2).mean(1)%1;return A[(c[:,1]*h).astype(int)%h,(c[:,0]*w).astype(int)%w,:3]
def seen(parts): # which triangles can be seen from outside, by rays from their middle to the open air
    from mathutils.bvhtree import BVHTree
    P=np.concatenate([x[1]for x in parts]);n=len(P)//3;t=BVHTree.FromPolygons(P.tolist(),np.arange(n*3).reshape(-1,3).tolist());T=P.reshape(-1,3,3);C=T.mean(1);N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);ar=np.linalg.norm(N,axis=1)/2;N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    D=np.array([[math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)]for e,k in((.02,10),(.35,10),(.8,6),(-.12,8))for a in np.arange(k)*2*math.pi/k+e]);ok=np.zeros(n,bool);dot=N@D.T;order=np.argsort(-np.abs(dot),1)
    for i in range(n):
        c=C[i];m=N[i] # a large panel can lie half under a trim strip: try near its corners and edges as well
        for c in([c]if ar[i]<2e-4 else[c]+[c*.12+T[i][k]*.88 for k in range(3)]+[c*.1+(T[i][k]+T[i][(k+1)%3])*.45 for k in range(3)]):
            for j in order[i][:14]:
                d=D[j];s_=1 if dot[i,j]>0 else -1
                if t.ray_cast((c+m*s_*.002).tolist(),d.tolist(),9)[0]is None:ok[i]=True;break
            if ok[i]:break
    return ok
def weld(p,q,uv,part):
    k=np.concatenate([np.round(p*5e3),np.round(q*40),np.round(uv*8192),part[:,None]],1).astype(np.int32);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True)
    inv=inv.ravel();o=np.full(len(i),-1);f=[] # vertices in the order they are first used, which packs better
    order=np.argsort(np.unique(inv,return_index=True)[1]);o[order]=np.arange(len(order));return i[order],o[inv].astype(np.uint32)
for name,C in CARS.items():
    if ONLY and name not in ONLY:continue
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f"{SRC}/{C['f']}.glb");lens=[];parts=[]
    for o in[o for o in bpy.context.scene.objects if o.type=='MESH']:
        mat=o.data.materials[0].name if o.data.materials else'';r=(0,WHITE,1)if C.get('scan')else C['rule'](o.name,mat)
        if C.get('bulb')and mat in C['bulb']:
            p,q,uv=tris(o,C['ax'])
            if len(p)>2:lens.append((p,q))
        if not r:continue
        p,q,uv=tris(o,C['ax'])
        if len(p)<3:continue
        if r=='pal':
            for w,R_ in palette(o,p,q,uv,C['L']):
                w=np.repeat(w,3)
                if w.any():parts.append([R_,p[w],q[w],uv[w],o.name])
        elif r in('mix','rub','side','whl','whl1','whl2','lens','lens2','amb'):parts.append([r,p,q,uv,o])
        elif r=='tex':
            c=texels(o,uv);l=c.mean(1);sat=c.max(1)-c.min(1);g=np.where((sat>.25)&(c[:,0]>c[:,2]*1.8),np.where(c[:,1]>c[:,0]*.35,2,1),np.where(l<.30,0,3));print('   texture',mat,o.name,[int((g==k).sum())for k in range(4)])
            for k,R_ in((0,BLK),(1,(13,RED,1)),(2,AMB),(3,CHR)):
                w=np.repeat(g==k,3)
                if w.any():parts.append([R_,p[w],q[w],uv[w],o.name])
        else:parts.append([r,p,q,uv,o.name])
    allp=np.concatenate([x[1]for x in parts if not C.get('box')or x[0]==PNT]);lo,hi=allp.min(0),allp.max(0);s=C['L']/(hi[2]-lo[2]);mid=(lo+hi)/2
    body=np.concatenate([x[1]for x in parts if x[0][0]in(0,4)]or[allp]);
    # wheels: found from the tyres
    if C.get('scan'):d=body[(np.abs(body[:,1]-lo[1]-.6)<.12)&(np.abs(body[:,2]-mid[2])<.5)&(np.abs(body[:,0])>.7)][:,0];mid[0]=(np.median(d[d>0])+np.median(d[d<0]))/2
    lens=[((a-[mid[0],lo[1],mid[2]])*s,b)for a,b in lens]
    for x in parts:x[1]=((x[1]-[mid[0],lo[1],mid[2]])*s*np.array(C.get('st',(1,1,1)))).astype(np.float32)
    if C.get('cull'):
        tz=[x[1]for x in parts if x[0]==TYR];ground=np.concatenate([x[1]for x in parts]);ground=ground[ground[:,1]<.03]
        def near(T): # distance from the nearest wheel's middle, in wheel radii
            if tz:t=np.concatenate(tz);f=t[t[:,2]>0];b=t[t[:,2]<0];w=((f[:,2].min()+f[:,2].max())/2,(b[:,2].min()+b[:,2].max())/2);R=(t[:,1].max()-t[:,1].min())/2
            else:low=ground;w=[(low[k][:,2].min()+low[k][:,2].max())/2 for k in(low[:,2]>0,low[:,2]<0)];R=C.get('R',.33)
            return np.minimum(np.hypot(T[:,1]-R,T[:,2]-w[0]),np.hypot(T[:,1]-R,T[:,2]-w[1]))/R
        for x in list(parts):
            if x[0]not in('mix','rub','side','whl','whl1','whl2','lens','lens2','amb'):continue
            T=x[1].reshape(-1,3,3).mean(1);out=np.abs(T[:,0])>.5
            if x[0]=='mix'and'wh'not in C:C['wh']=[(ground[k][:,2].min()+ground[k][:,2].max())/2 for k in(ground[:,2]>0,ground[:,2]<0)]+[C['R']];print('   wheels',C['wh'])
            if x[0]=='mix':G=mix(x[4],x[1],x[3],C,s)
            elif x[0]=='rub':w=(near(T)<1.03)&out;G=[(w,TYR),(~w,BLK)] # tyres and trim share a material
            elif x[0]=='whl':w=(near(T)<.95)&out;G=[(w,RIM),(~w,DIM)]
            elif x[0]=='whl2':w=near(T)<1.3;G=[(w,RIM),(~w,(3,0x9aa1a5,1))]
            elif x[0]=='whl1':w=(near(T)<.95)&out;G=[(w,(2,0xb4b9bd,1)),(~w,DIM)]
            elif x[0]=='lens':w=T[:,2]>0;G=[(w,LMP),(~w,LRED)]
            elif x[0]=='lens2':w=T[:,2]>1.3;G=[(w,LMP),(~w,DIM)]
            elif x[0]=='amb':w=np.abs(T[:,2])>1.6;G=[(w,AMB)]
            else: # doors, roof and boot lid carry the trim's material: big outer panels are paint
                P_=x[1].reshape(-1,3,3);ar=np.linalg.norm(np.cross(P_[:,1]-P_[:,0],P_[:,2]-P_[:,0]),axis=1)/2;w=(near(T)>1.04)&C['panel'](T);G=[(w,PNT),(~w,BLK)]
            print('   sorted',x[0],[(g[1][0],hex(g[1][1]),int(g[0].sum()))for g in G])
            for w,R_ in G:
                w=np.repeat(w,3)
                if w.any():parts.append([R_,x[1][w],x[2][w],x[3][w],''])
            parts=[y for y in parts if y is not x]
        for x in list(parts): # lenses go, windows stay
            if x[0]=='hi':
                if C.get('tt'): # rear lamp lenses share the glass material
                    T=x[1].reshape(-1,3,3).mean(1);w=(T[:,2]<-C['L']*.33)&(T[:,1]<C['tt'])&(np.abs(T[:,0])>C.get('tx',.40));w=np.repeat(w,3);parts.append([LRED,x[1][w],x[2][w],x[3][w],'']);x[1],x[2],x[3]=x[1][~w],x[2][~w],x[3][~w]
                w=np.repeat(x[1].reshape(-1,3,3)[...,1].mean(1)>C['belt']-.06,3);x[0]=WIN;x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
            if x[0]=='tyre':
                T=x[1].reshape(-1,3,3).mean(1);w=np.repeat((np.abs(np.abs(T[:,2])-1.42)<.50)&(T[:,1]<.85)&(np.abs(T[:,0])>.62),3);parts.append([BLK,x[1][~w],x[2][~w],x[3][~w],x[4]]);x[0]=(1,0x101011,.6);x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
            if x[0][0]in(1,2): # no spare wheel, no parts under the floor
                T=x[1].reshape(-1,3,3).mean(1);w=np.repeat(np.abs(T[:,0])>.55,3);x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
        for x in list(parts):
            T=x[1].reshape(-1,3,3).mean(1)
            if 'top'in C:w=np.repeat(x[1].reshape(-1,3,3)[...,1].max(1)<C['top'],3);x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w];T=T[w[::3]] # no aerial
            if 'lamp'in C and x[0][0]==3: # the inside of the headlamps is silver
                x0,x1,y0,y1,z0=C['lamp'];w=np.repeat((np.abs(T[:,0])>x0)&(np.abs(T[:,0])<x1)&(T[:,1]>y0)&(T[:,1]<y1)&(T[:,2]>z0),3);parts.append([DIM,x[1][w],x[2][w],x[3][w],'']);x[1],x[2],x[3]=x[1][~w],x[2][~w],x[3][~w]
            if name=='golf'and x[0]==LRED:x[0]=PNT
            if name=='golf'and x[0][0]==3:T=x[1].reshape(-1,3,3).mean(1);w=np.repeat(((T[:,1]<.40)|(T[:,1]<.56)&(np.abs(T[:,0])>.42))&(T[:,2]<-1.5),3);parts.append([PNT,x[1][w],x[2][w],x[3][w],'']);x[1],x[2],x[3]=x[1][~w],x[2][~w],x[3][~w]
            if 'rlamp'in C and x[0][0]in(3,4,13): # one clean red lamp, cut out along straight lines
                T=x[1].reshape(-1,3,3).mean(1);x0,y0,y1=C['rlamp'];w=np.repeat((np.abs(T[:,0])>x0-.25)&(T[:,1]>y0-.25)&(T[:,1]<y1+.25)&(T[:,2]<-C['L']*.36),3);IN=[];REST=[]
                for t in np.concatenate([x[1][w],x[2][w]],1).reshape(-1,3,6):
                    sx=1 if t[:,0].mean()>0 else -1;cur=list(t)
                    for f in(lambda v:v[0]*sx-x0,lambda v:v[1]-y0,lambda v:y1-v[1],lambda v:-v[2]-C['L']*.435):
                        i_=[];o_=[]
                        for a_,b_ in zip(cur,cur[1:]+cur[:1]):
                            fa,fb=f(a_),f(b_);(i_ if fa>=0 else o_).append(a_)
                            if fa*fb<0:c_=a_+(b_-a_)*fa/(fa-fb);i_.append(c_);o_.append(c_)
                        REST+=[v for k in range(1,len(o_)-1)for v in(o_[0],o_[k],o_[k+1])];cur=i_
                        if len(cur)<3:break
                    else:IN+=[v for k in range(1,len(cur)-1)for v in(cur[0],cur[k],cur[k+1])]
                f_=lambda V:np.array(V,np.float32).reshape(-1,6)
                IN=f_(IN);REST=f_(REST);z=lambda V:np.zeros((len(V),2),np.float32);parts.append([LRED,IN[:,:3],IN[:,3:],z(IN),'']);x[1],x[2],x[3]=np.concatenate([x[1][~w],REST[:,:3]]),np.concatenate([x[2][~w],REST[:,3:]]),np.concatenate([x[3][~w],z(REST)])
        if lens: # a lit bulb behind each headlamp glass
            p=np.concatenate([x[0]for x in lens]);q=np.concatenate([x[1]for x in lens]);D=[];N=[]
            for sx in(1,-1):
                w=(p[:,0]*sx>.45)&(p[:,1]>C.get('b0',.60))&(p[:,1]<1.14)&(p[:,2]>1.4);P_=p[w]
                if not len(P_):print('   no lens');continue
                c=(P_.min(0)+P_.max(0))/2;i=np.argmin(np.abs(P_[:,0]-c[0])*.6+np.abs(P_[:,1]-c[1])-P_[:,2]*.2);n=np.array([sx*.30,.12,.95]);n/=np.linalg.norm(n);b=P_[i]+n*C.get('bo',.004);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);v=np.cross(n,u);print('   bulb',b.round(2),'lens',P_.min(0).round(2),P_.max(0).round(2))
                for k in range(16):
                    f=lambda j:b+C.get('br',.042)*(u*math.cos(j*math.pi/8)+v*math.sin(j*math.pi/8));D+=[b,f(k),f(k+1)];N+=[n]*3
            bulb=[(13,0xfffffe,1),np.array(D,np.float32),np.array(N,np.float32),np.zeros((len(D),2),np.float32),''];parts.append(bulb)
        if name=='golf': # keep the edge of the lamps crisp
            for x in parts:
                if x[0]==LRED:x[0]=(13,RED,6)
        G={} # one mesh for each kind and colour
        for x in parts:
            if len(x[1]):G.setdefault((x[0][0],x[0][1]),[]).append(x)
        parts=[[(k[0],k[1],np.average([x[0][2]for x in v],weights=[len(x[1])for x in v])),*[np.concatenate([x[i]for x in v])for i in(1,2,3)],'']for k,v in G.items()]
        if C.get('tyres'): # a deep tread falls apart when thinned: turn a plain tyre of the same size
            for x in parts:
                if x[0][0]!=1:continue
                T=[];Q=[];p=x[1]
                for sx in(1,-1):
                    for f in(1,-1):
                        w=p[(p[:,0]*sx>0)&(p[:,2]*f>0)];zc=(w[:,2].min()+w[:,2].max())/2;R=(w[:,1].max()-w[:,1].min())/2;yc=w[:,1].min()+R;x0,x1=np.abs(w[:,0]).min(),np.abs(w[:,0]).max();n=26
                        pr=[(x1-.035,R*.66),(x1-.004,R*.74),(x1,R*.86),(x1-.02,R*.965),(x1-.05,R),(x0+.05,R),(x0+.02,R*.965),(x0,R*.84),(x0+.03,R*.66)]
                        def pt(i,j):t=2*math.pi*j/n;return[sx*pr[i][0],yc+pr[i][1]*math.cos(t),zc+pr[i][1]*math.sin(t)]
                        for i in range(len(pr)-1):
                            dx,dr=pr[i+1][0]-pr[i][0],pr[i+1][1]-pr[i][1];l=math.hypot(dx,dr);nx,nr=dr/l*1,-dx/l
                            for j in range(n):
                                a_,b_,c_,d_=pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j);N_=lambda j:[sx*nx,nr*math.cos(2*math.pi*j/n),nr*math.sin(2*math.pi*j/n)]
                                for t_,n_ in(((a_,b_,c_),(j,j+1,j+1)),((a_,c_,d_),(j,j+1,j))):
                                    nn=[N_(k)for k in n_];fl=np.dot(np.cross(np.subtract(t_[1],t_[0]),np.subtract(t_[2],t_[0])),nn[0])<0
                                    if fl:t_,nn=(t_[0],t_[2],t_[1]),(nn[0],nn[2],nn[1])
                                    T+=list(t_);Q+=nn
                x[1]=np.array(T,np.float32);x[2]=np.array(Q,np.float32);x[3]=np.zeros((len(T),2),np.float32)
        if name=='range': # the letters on the bonnet smear when thinned
            for x in parts:
                if x[0][0]in(3,7):T=x[1].reshape(-1,3,3).mean(1);w=np.repeat(~((T[:,1]>1.0)&(T[:,2]>1.2)&(np.abs(T[:,0])<.62)&(T[:,2]<2.36)),3);x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
        n0=sum(len(x[1])for x in parts)//3
        ty=lambda x:x[0][0]==1 and C.get('tyres')or x[0][1]==0xfffffe
        for x in parts:
            if not ty(x):x[1],x[2],x[3]=thin(x[1],x[2],x[3],min(1,C.get('pre',110000)/n0))
        ok=seen(parts);at=0
        for x in parts:n=len(x[1])//3;w=np.repeat(ok[at:at+n],3);at+=n;x[1],x[2],x[3]=x[1][w],x[2][w],x[3][w]
        parts=[x for x in parts if len(x[1])];tot=sum(len(x[1])/3*x[0][2]for x in parts);f=C.get('near',26000)/tot;print('   from',n0,'to',int(at),'seen',int(ok.sum()))
        for x in parts:x[0]=(x[0][0],x[0][1],1 if ty(x)else min(1,x[0][2]*f))
    if name=='gwagon': # the model has no tail lamps
        B_=np.concatenate([x[1]for x in parts if x[0][0]in(3,4)]);z=B_[(np.abs(np.abs(B_[:,0])-.80)<.10)&(np.abs(B_[:,1]-.80)<.07)][:,2].min()-.004;T=[]
        for sx in(1,-1):a_,b_,c_,d_=[[sx*x_,y_,z]for x_,y_ in((.60,.745),(.60,.86),(.82,.86),(.82,.745))];T+=[a_,b_,c_,a_,c_,d_]if sx>0 else[a_,c_,b_,a_,d_,c_]
        F_=B_[(B_[:,2]>1.6)&(np.abs(np.abs(B_[:,0])-.745)<.10)&(np.abs(B_[:,1]-.95)<.08)];print('   lamp front',F_[:,2].max() if len(F_) else None);zf=(F_[:,2].max() if len(F_) else 2.2)+.006
        for r0,r1,R_,dz in((0,.085,(13,WHITE,1),.004),(.085,.118,(7,0xcfd4d8,1),0)):
            D=[]
            for sx in(1,-1):
                for i in range(20):
                    f=lambda r,j:[sx*.745+r*math.cos(j*math.pi/10),.95+r*math.sin(j*math.pi/10),zf+dz];D+=[f(r0,i),f(r1,i),f(r1,i+1)]+([f(r0,i),f(r1,i+1),f(r0,i+1)]if r0 else[])
            D=np.array(D,np.float32);parts.append([R_,D,np.tile(np.array([0,0,1],np.float32),(len(D),1)),np.zeros((len(D),2),np.float32),''])
        T=np.array(T,np.float32);parts.append([(13,RED,1),T,np.tile(np.array([0,0,-1],np.float32),(len(T),1)),np.zeros((len(T),2),np.float32),''])
    if C.get('scan'):
        P=parts[0][1];Q=np.concatenate([x[1]for x in parts]);low=Q[(Q[:,1]<.03)&(np.abs(Q[:,0])>.6)];wf=(low[low[:,2]>0][:,2].min()+low[low[:,2]>0][:,2].max())/2;wr=(low[low[:,2]<0][:,2].min()+low[low[:,2]<0][:,2].max())/2;R=.342;cx=.80
    else:
        t=np.concatenate([x[1]for x in parts if x[0][0]==1]);f=t[t[:,2]>0];b=t[t[:,2]<0];wf=(f[:,2].min()+f[:,2].max())/2;wr=(b[:,2].min()+b[:,2].max())/2;R=(f[:,1].max()-f[:,1].min())/2;l=t[t[:,0]>0];cx=(l[:,0].min()+l[:,0].max())/2
    if name=='golf': # the model's front windows are wound down
        T=[]
        R_=[(.93,-.33,.60,.865),(1.0,-.42,.49,.84),(1.05,-.43,.44,.815),(1.10,-.44,.35,.79),(1.15,-.45,.25,.76),(1.20,-.455,.14,.73),(1.25,-.455,.03,.70),(1.30,-.45,-.09,.67),(1.35,-.43,-.21,.635)]
        for side in(1,-1):
            for (y0,b0,f0,x0),(y1,b1,f1,x1)in zip(R_,R_[1:]):
                a_,b_,c_,d_=[[side*(x-.012)*.94,y*1.02,z]for x,y,z in((x0,y0,f0),(x0,y0,b0),(x1,y1,b1),(x1,y1,f1))];T+=[a_,b_,c_,a_,c_,d_]if side>0 else[a_,c_,b_,a_,d_,c_]
        T=np.array(T,np.float32);nn=np.cross(T[1::3]-T[::3],T[2::3]-T[::3]);nn/=np.linalg.norm(nn,axis=1,keepdims=True);assert (nn[:,0]*T[::3,0]>0).all();parts.append([(12,WHITE,1),T,np.repeat(nn,3,0).astype(np.float32),np.zeros((len(T),2),np.float32),'w'])
    if name=='van': # the model is a goods van: give it the passenger bus's rear side windows
        ys=[1.25,1.46,1.62,1.80];xs=[.92,.90,.88,.845]
        for kd,col,out,g in((3,0x0b0c0d,.006,0),(12,WHITE,.010,.035)):
            for side in(1,-1):
                T=[];y=np.linspace(1.27+g,1.785-g,6)
                for i in range(5):
                    e=lambda k:.05*(k in(0,5)) # corners taken off
                    a_,b_,c_,d_=[[side*(np.interp(Y,ys,xs)+out),Y,z]for Y,z in((y[i],-.76-g-e(i)),(y[i],-2.02+g+e(i)),(y[i+1],-2.02+g+e(i+1)),(y[i+1],-.76-g-e(i+1)))]
                    T+=[a_,b_,c_,a_,c_,d_]if side>0 else[a_,c_,b_,a_,d_,c_]
                T=np.array(T,np.float32);n=np.tile(np.array([side*.99,.13,0],np.float32),(len(T),1));parts.append([(kd,col,1),T,n,np.zeros((len(T),2),np.float32),'w'])
    B=np.concatenate([x[1]for x in parts if x[0][0]in(0,4)]);door=B[(np.abs(B[:,2])<.6)&(B[:,1]<.75)];W=2*np.percentile(np.abs(door[:,0]),98 if C.get('scan')else 100);H=np.concatenate([x[1] for x in parts])[:,1].max()
    print(name,'scale',round(s,5),'W',round(W,3),'H',round(H,3),'R',round(R,3),'wf',round(wf,3),'wr',round(wr,3),'cx',round(cx,3))
    if C.get('scan'):
        p,q,uv=[np.concatenate([x[k]for x in parts])for k in(1,2,3)];p,q,uv=thin(p,q,uv,C.get('near',30000/(len(p)/3)),45)
        t=p.reshape(-1,3,3);rad=lambda z:np.hypot(t[...,1]-R,t[...,2]-z);inn=np.abs(t[...,0]).min(1)>.60
        w=np.zeros(len(t),int)
        for k,z in((1,wf),(2,wr)):w[(rad(z).max(1)<R*1.06)&inn]=k
        cut=np.zeros(len(t),bool)
        for z in(wf,wr):cut|=(rad(z).min(1)<R*1.0)&(w==0)&inn
        keep=~cut;f3=np.repeat(keep,3);w3=np.repeat(w,3)[f3];p,q,uv=p[f3],q[f3],uv[f3]
        table=[[0,WHITE,0,0],[0,WHITE,1,0],[0,WHITE,1,1]];lod0=[(p,q,uv,np.where(w3==1,1,np.where(w3==2,2,0)))]
    else:
        table=[];lod0=[]
        for r,p,q,uv,on in parts:
            kd,col,ra=r;zc=p.reshape(-1,3,3)[...,2].mean(1);g=[(slice(None),0,0)]
            if kd in(1,2):g=[(np.repeat(zc>0,3),1,0),(np.repeat(zc<=0,3),1,1)]
            for sel,wh,rear in g:
                e=[kd,col,wh,rear]
                if e not in table:table.append(e)
                P_,Q_,U_=thin(p[sel],q[sel],uv[sel],ra);lod0.append((P_,Q_,U_*0,np.full(len(P_),table.index(e))))
    if C.get('scan'):
        im=next(i for i in bpy.data.images if i.size[0]>64);n0=im.size[0];A=np.empty(n0*n0*4,np.float32);im.pixels.foreach_get(A);A=A.reshape(n0,n0,4)[...,:3];N=2048;A=A.reshape(N,n0//N,N,n0//N,3).mean((1,3))
        p,q,uv,t=lod0[0];c_=uv.reshape(-1,3,2).mean(1);lm=A.mean(2)[np.clip((c_[:,1]*N).astype(int),0,N-1),np.clip((c_[:,0]*N).astype(int),0,N-1)];T_=p.reshape(-1,3,3).mean(1);rr=np.minimum(np.hypot(T_[:,1]-R,T_[:,2]-wf),np.hypot(T_[:,1]-R,T_[:,2]-wr))
        ok_=np.repeat(~((t[::3]>0)&(rr>R*.86)&(lm>.42)),3);lod0=[(p[ok_],q[ok_],uv[ok_],t[ok_])] # bits of the painted arch that came along with the wheel
        def area(sel,wheel=0): # the parts of the texture that these triangles use
            M=np.zeros((N,N),bool);p,q,uv,t=lod0[0];T=p.reshape(-1,3,3);Uv=uv.reshape(-1,3,2)*N
            for k in np.nonzero(sel(T)&((t[::3]>0)==bool(wheel))&(np.ptp(Uv,axis=1).max(1)<140))[0]:
                a_,b_,c_=Uv[k];x0,y0=np.floor(Uv[k].min(0)).astype(int)-1;x1,y1=np.ceil(Uv[k].max(0)).astype(int)+2;x0=max(x0,0);y0=max(y0,0);x1=min(x1,N);y1=min(y1,N)
                X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);d=(b_[1]-c_[1])*(a_[0]-c_[0])+(c_[0]-b_[0])*(a_[1]-c_[1])
                if abs(d)<1e-9:continue
                u=((b_[1]-c_[1])*(X-c_[0])+(c_[0]-b_[0])*(Y-c_[1]))/d;v=((c_[1]-a_[1])*(X-c_[0])+(a_[0]-c_[0])*(Y-c_[1]))/d;M[y0:y1,x0:x1]|=(u>-.05)&(v>-.05)&(u+v<1.05)
            return M
        def blur(x,k):
            for ax in(0,1):c=np.cumsum(np.pad(x,[(k+1,k)if i==ax else(0,0)for i in(0,1)],mode='edge'),axis=ax);x=(np.take(c,np.arange(2*k+1,2*k+1+N),ax)-np.take(c,np.arange(0,N),ax))/(2*k+1)
            return x
        lum=A.mean(2);sat=A.max(2)-A.min(2);m_=lambda T:T.mean(1)
        # sRGB values. The windows are a flat dark grey, lighter than the black trim
        cab=area(lambda T:(m_(T)[:,1]>.86)&(m_(T)[:,2]<1.45)&(m_(T)[:,2]>-2.05));win=blur((cab&(lum>.15)&(lum<.45)&(sat<.09)).astype(np.float32),2)>.5
        lampz=area(lambda T:(m_(T)[:,2]>1.55)&(m_(T)[:,1]>.55)&(m_(T)[:,1]<.86)&(np.abs(m_(T)[:,0])>.36)&(np.abs(m_(T)[:,0])<.92));tail=area(lambda T:m_(T)[:,2]<-1.7)
        red=tail&(A[...,0]>.30)&(A[...,0]>A[...,1]*2.2);led=lampz&(blur(lum.astype(np.float32),14)<.52)&(lum>.36)&(sat<.12);sig=lampz&(sat>.35)
        paint=np.clip((lum-.40)/.14,0,1)*(sat<.14)*~win*~led;paint*=np.clip((blur(lum.astype(np.float32),4)-.26)/.12,0,1)
        badge=area(lambda T:(np.abs(m_(T)[:,0])<.13)&(((m_(T)[:,2]>2.1)&(m_(T)[:,1]>.55)&(m_(T)[:,1]<.86))|((m_(T)[:,2]<-2.0)&(m_(T)[:,1]>.80)&(m_(T)[:,1]<.99))));front=badge&(blur(lum.astype(np.float32),20)<.55);paint[front]=0
        body=area(lambda T:np.ones(len(T),bool));fr=body&~lampz&~tail&~front&~win # pale fringes round the paint become dark trim
        base=np.array([.875,.87,.86]);col=A/base;C1=np.clip(A*(1-paint[...,None])+np.clip(col,0,1.0)*paint[...,None],0,1);C1[led]=np.clip(C1[led]*1.5,0,1);C1[win]=.05;k_=fr&(paint<.98);C1[k_]=np.where(k_[...,None],np.minimum(A,.10)*(1-paint[...,None])+np.clip(col,0,1)*paint[...,None],C1)[k_];k_=area(lambda T:np.ones(len(T),bool),1)&~body;C1[k_]=np.minimum(A[k_],.44)
        # a scan's glass is lumpy: give each window one smooth curve
        p,q,uv,t=lod0[0];ij=np.clip((uv*N).astype(int),0,N-1);g_=win[ij[:,1],ij[:,0]]&(t==0);Fn=np.repeat(np.cross(p[1::3]-p[0::3],p[2::3]-p[0::3]),3,0);Fn/=np.linalg.norm(Fn,axis=1,keepdims=True)+1e-9
        rr=np.minimum(np.hypot(p[:,1]-R,p[:,2]-wf),np.hypot(p[:,1]-R,p[:,2]-wr));q[(t==0)&(rr<R*1.3)&(np.abs(p[:,0])>.6)&(paint[ij[:,1],ij[:,0]]<.6)]=[0,-1,0] # no shine on the dark lip inside the arches
        for w_ in(Fn[:,0]>.6,Fn[:,0]<-.6,(np.abs(Fn[:,0])<=.6)&(p[:,2]>.2),(np.abs(Fn[:,0])<=.6)&(p[:,2]<=-.9)):
            s_=g_&w_
            if s_.sum()<60:continue
            X=p[s_];B_=np.stack([np.ones(len(X)),X[:,0],X[:,1],X[:,2]],1);k,*_=np.linalg.lstsq(B_,q[s_],rcond=None);Y=B_@k;q[s_]=Y/np.linalg.norm(Y,axis=1,keepdims=True)
        for fn,D in(('',C1),('-m',np.stack([paint,win.astype(np.float32),(red|led|sig).astype(np.float32)],2))):
            o=bpy.data.images.new('o'+fn,N,N);o.pixels.foreach_set(np.concatenate([D,np.ones((N,N,1))],2).astype(np.float32).ravel());o.file_format='WEBP';o.filepath_raw=f'{OUT}/{name}{fn}.webp';o.save(quality=86)
    lods=[lod0];
    for ratio in(C['far'],C['far']*(.10 if name=='camry07'else .24)):
        L=[]
        for P_,Q_,U_,T_ in lod0:
            for i in np.unique(T_):
                s_=T_==i;k=table[i][0];n=s_.sum()/3
                if ratio<.08 and(k==7 or n<60 and k!=13):continue
                r=thin(P_[s_],Q_[s_],U_[s_],min(1,max(ratio*(1.6 if k in(0,4,12)else .8),8/n)),60);L.append((*r,np.full(len(r[0]),i)))
        lods.append(L)
    blob=b'';info=[]
    for L in lods:
        p,q,uv,t=[np.concatenate([x[k]for x in L])for k in range(4)];i,ix=weld(p,q,uv,t.astype(np.int64));n=len(i)
        P16=np.round(p[i]*8192).clip(-32767,32767).astype('<i2');Q8=np.round(q[i]*127).astype(np.int8);T8=t[i].astype(np.uint8);U=np.round((uv[i]%1.0001)*65535).astype('<u2')if C.get('scan')else np.zeros((0,2),'<u2')
        big=n>65535;chunk=[P16.tobytes(),Q8.tobytes(),T8.tobytes(),U.tobytes(),ix.astype('<u4'if big else'<u2').tobytes()]
        info.append(dict(n=int(n),i=int(len(ix)),big=big))
        for c in chunk:blob+=c+b'\0'*(-len(c)%4)
    cab=None
    if C.get('cull')or C.get('glass'):
        g=np.concatenate([x[1]for x in parts if x[0][0]==12]);side=g[np.abs(g[:,0])>W*.36];fr=g[(np.abs(g[:,0])<.4)&(g[:,2]>0)];bl=np.percentile(side[:,1],4);d=fr[:,2].max()-.42;bk=side[:,2].min()+.05;cab=dict(rows=C.get('rows')or[round(float(v),2)for v in(d-.80,d-1.72,d-2.50)if v>bk+.35],dash=round(float(d),2),back=round(float(bk),2),bl=round(float(bl),2));print('   cab',cab)
    h=json.dumps(dict(cab=cab,L=C['L'],W=round(float(W),3),H=round(float(H),3),r=round(float(R),4),wf=round(float(wf),4),wr=round(float(wr),4),cx=round(float(cx),4),py=C['py'],ry=C['ry'],scan=C.get('scan',0),parts=table,lods=info)).encode();h+=b' '*(-(len(h))%4)
    z=gzip.compress(struct.pack('<I',len(h))+h+blob,9,mtime=0);open(f'{OUT}/{name}.bin','wb').write(z);print('  ',[x['i']//3 for x in info],len(z)//1000,'kB')
