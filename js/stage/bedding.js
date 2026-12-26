// A padded cover over the existing rust bedspread. The leading fold draws back
// as the sleeper sits up, and rests inside the baked mattress when flat.
export function bedding(T, actor) {
  const width=48, depth=24;
  const cloth=new T.PlaneGeometry(1,1,width,depth);
  const position=cloth.attributes.position;
  const colors=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);
  cloth.setAttribute('color',colors);
  const quilt=new T.Mesh(cloth,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  actor.room.scene.add(quilt);
  quilt.frustumCulled=false;
  const rust=new T.Color(.89,.174,.065), gold=new T.Color(1,.71,.35);
  const tint=new T.Color();
  for(let j=0;j<=depth;j++) for(let i=0;i<=width;i++) {
    const v=2*j/depth-1;
    const band=i===1 || i===2 || i===5;
    tint.copy(band ? gold : rust).multiplyScalar((1-.45*Math.max(v,0))*
      (i===3 ? .57 : i===0 ? .72 : 1)*(.91+.08*Math.sin(i*.7+v)));
    colors.setXYZ(j*(width+1)+i,tint.r,tint.g,tint.b);
  }
  return {
    draw(tuck,time) {
      quilt.visible=tuck>0;
      if (!quilt.visible) return;
      const breath=.011*Math.sin(2.2*time);
      for(let j=0;j<=depth;j++) for(let i=0;i<=width;i++) {
        const u=i/width, v=2*j/depth-1;
        const fall=Math.max(0,1-Math.pow(v,6));
        const loft=.359-.019*u+.02*Math.cos(7*u+v)+breath*(1-u);
        const fold=.055*Math.exp(-(((u-.052)/.048)**2));
        const edge=-3.32+.105*v*v+1.20*(1-tuck);
        const x=edge+(-1.68-edge)*u, z=-1.85+.61*v;
        const y=.927+tuck*fall*Math.min(1,(1-u)*5)*(loft+fold+.012*Math.sin(u*26+v*5));
        position.setXYZ(j*(width+1)+i,x,y,z);
      }
      position.needsUpdate=true;
    },
    dispose() { quilt.removeFromParent(); cloth.dispose(); quilt.material.dispose(); },
  };
}
