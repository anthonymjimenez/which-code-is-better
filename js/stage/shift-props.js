// Physical traces of the morning shift, in the coordinates of render/rooms.py.
import { reached } from '../shift.js';

export function dressShift(T,room,s) {
  const group = new T.Group();
  room.scene.add(group);
  function item(geometry,color,x,y,z) {
    const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.48}));
    mesh.position.set(x,y,z); mesh.castShadow = true; group.add(mesh);
    return mesh;
  }
  const box = (w,h,d,...args) => item(new T.BoxGeometry(w,h,d),...args);
  const disc = (r,b,h,...args) => item(new T.CylinderGeometry(r,b,h,28),...args);
  if (s.room === 'lounge' && s.cover && !reached(s,'check')) {
    if (s.cover === 'manual') {
      for (const [x,z,count] of [[-1.3,-.72,5],[-.92,-.36,3]]) {
        for (let i = 0; i < count; i++) {
          const y = .52+.065*i;
          disc(.17,.086,.124,['#ffbf65','#e0f2ee','#e88178'][i%3],x,y,z);
          disc(.165,.165,.014,'#f5eed8',x,y+.063,z);
        }
        box(.022,.26,.025,'#b2b8ca',x+.08,.62+.065*count,z).rotation.z = -.5;
      }
    } else if (reached(s,'quiet')) {
      box(.54,.05,.25,'#3b555f',-1.2,.5,-.52);
      box(.085,.31,.08,'#cb7241',-1.2,.66,-.58);
      item(new T.TorusGeometry(.3,.035,10,32),'#346782',-1.2,.88,-.44);
      for (let i=0;i<3;i++) {
        const a = i*Math.PI*2/3;
        const blade = item(new T.SphereGeometry(.135,14,10),'#d46c36',-1.2+.136*Math.sin(a),.88+.136*Math.cos(a),-.44);
        blade.rotation.z = -a; blade.scale.set(.56,1,.23);
      }
      item(new T.SphereGeometry(.072,12,8),'#e9b757',-1.2,.88,-.42);
    }
  }
  if (s.room === 'kitchen') {
    for (const x of [-2.86,-2.54]) {
      const y = reached(s,'quiet') ? 1.66 : 1.51;
      box(.213,.258,.048,'#b35e27',x,y,-2.3);
      box(.181,.226,.052,'#ffda8e',x,y,-2.3);
    }
    if (s.step === 'breakfast') box(.135,.29,.009,'#fff6e3',-2.47,1.44,-2.04).rotation.z = -.26;
  }
  if (s.room === 'quarters' && reached(s,'toast')) {
    box(.31,.39,.012,'#ffedc1',.42,1.14,-2.27).rotation.z = -.12;
    box(.102,.04,.02,'#4ca0a5',.4,1.34,-2.25);
    for (let j=0;j<3;j++) box(.17,.013,.022,'#3c4965',.41,1.22-j*.045,-2.26);
    box(.13,.033,.025,'#bc3f29',.46,1.02,-2.26).rotation.z = .19;
  }
  return () => {
    room.scene.remove(group);
    group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  };
}
