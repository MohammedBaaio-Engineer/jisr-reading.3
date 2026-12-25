/* ================= Sahm the boy: the same joints and the same movement, a new body ================= */
const J={},N2=new T.Group();{const SK='#c68a5e',SK2='#b87a50',HR_='#23150f',LB='#6b3f25',GD='#d6a748',WH='#f3ecdc',S=new T.SphereGeometry(1,26,20);
 const jn=(n,p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);J[n]=g;return g};
 const hips=jn('hips',N2,0,.4,0),ch=jn('chest',hips,0,.26,0),hd=jn('head',ch,0,.15,0);
 J.thM=new T.MeshLambertMaterial({color:0xf6f0e2,side:T.DoubleSide});J.scM=new T.MeshLambertMaterial({color:0x7a2874,side:T.DoubleSide});
 const cl=(m,l,p)=>{const o=new T.Mesh(merge(l),m);o.castShadow=true;p.add(o);return o},th=(l,p)=>cl(J.thM,l,p),sc=(l,p)=>cl(J.scM,l,p);
 // the thobe: chest, sleeves and a skirt that follows both legs
 th([part(S,'#fff',0,0,.01,0,0,0,.19,.2,.17),part(S,'#fff',0,-.16,.006,0,0,0,.2,.16,.178)],ch);
 ch.add(M([part(box,'#d9cfb8',0,-.03,-.166,-.06,0,0,.036,.2,.02),...[0,1,2].map(i=>part(S,GD,0,.03-i*.06,-.181+i*.002,0,0,0,.009,.009,.006))]));
 const limb=(p,n,x,y,z,a,b)=>{const u=jn(n+'u',p,x,y,z),l=jn(n+'l',u,0,-a,0);return[u,l,a,b]};
 for(const[k,n]of[[-1,'aL'],[1,'aR']]){const[u,l,a,b]=limb(ch,n,k*.17,.05,0,.135,.12);
  th([part(S,'#fff',0,0,0,0,0,0,.075,.072,.075),part(new T.CylinderGeometry(.068,.075,1,18),'#fff',0,-a/2,0,0,0,0,1,a+.02,1)],u);
  th([part(S,'#fff',0,0,0,0,0,0,.075),part(new T.CylinderGeometry(.073,.083,1,18,1,true),'#fff',0,-b/2+.005,0,0,0,0,1,b,1)],l);
  l.add(M([cap(SK,0,-b+.0,0,.04,.09),part(S,SK,0,-b-.055,-.004,0,0,0,.052,.056,.046),part(S,SK,-k*.038,-b-.04,-.03,0,0,k*.4,.018,.032,.02),...[0,1,2].map(i=>part(S,SK2,(i-1)*.027,-b-.095,-.016,0,0,0,.016,.022,.018))]))}
 for(const[k,n]of[[-1,'lL'],[1,'lR']]){const[u,l,a,b]=limb(hips,n,k*.1,-.02,.01,.18,.165);u.add(M([cap(WH,0,-a/2,0,.075,a+.08)]));
  l.add(M([part(S,WH,0,0,0,0,0,0,.072),cap(WH,0,-b/2+.02,0,.06,b),part(S,SK,0,-b-.02,.004,0,0,0,.05,.055,.055),part(S,SK,0,-b-.052,-.05,0,0,0,.064,.038,.115),
   part(S,LB,0,-b-.082,-.044,0,0,0,.08,.02,.138),part(new T.TorusGeometry(1,.2,8,20),LB,0,-b-.045,-.075,.35,0,0,.066,.046,.09),part(new T.TorusGeometry(1,.16,8,20),LB,0,-b-.02,.02,PI/2,0,0,.056,.06,.07)]))}
 {const g=new T.CylinderGeometry(1,1,1,40,14,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=max(0,.5-p.getY(i)),a=Math.atan2(p.getX(i),p.getZ(i)),r=lerp(.192,.262,t**1.25)+sin(a*8)*.011*t*t;p.setXYZ(i,sin(a)*r,.13-t*.43,cos(a)*r*lerp(.92,.9,t)+.006)}g.computeVertexNormals();
  const I=[],Wt=[];for(let i=0;i<p.count;i++){const t=(.13-p.getY(i))/.43,w=smooth(clamp((t-.12)/.88,0,1))*.82,sx_=smooth(clamp(p.getX(i)/.3+.5,0,1));I.push(0,1,2,0);Wt.push(1-w,w*(1-sx_),w*sx_,0)}
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(Wt,4));const m=new T.SkinnedMesh(g,J.thM);m.castShadow=true;m.frustumCulled=false;hips.add(m);N2.updateMatrixWorld(true);m.bind(new T.Skeleton([hips,J.lLu,J.lRu]));J.skirt=m}
 // the satchel of books: strap across the chest, bag on the hip
 {ch.add(M([part(new T.TorusGeometry(1,.075,6,48),LB,.0,-.075,.008,PI/2,.72,0,.262,.196,.3)]));
 hips.add(M([part(box,'#7c4a2b',.245,.03,.05,0,PI/2+.1,.06,.2,.17,.075),part(box,'#5a3320',.262,.065,.05,0,PI/2+.1,.06,.206,.09,.082),part(box,GD,.303,.03,.045,0,PI/2+.1,.06,.03,.035,.012),
  part(box,'#1f6b62',.232,.13,.015,0,PI/2+.1,.12,.1,.1,.026),part(box,'#fff6df',.238,.127,.015,0,PI/2+.1,.12,.092,.094,.018),part(box,'#8c2f3a',.262,.12,.08,0,PI/2+.1,0,.085,.1,.024)]))}
 // the scarf his grandmother wove
 const tr2=new T.TorusGeometry(1,.4,12,28);sc([part(tr2,'#fff',0,.128,.004,PI/2-.1,0,0,.15,.15,.2),part(tr2,'#fff',0,.092,-.012,PI/2-.3,0,.05,.162,.158,.13),part(S,'#fff',.1,.118,.15,0,0,0,.055,.05,.045)],ch);
 J.sc=[];for(const k of[0,1]){let p=ch;const a=[];for(let i=0;i<5;i++){const g=new T.Group();g.position.set(i?0:.1+k*.05,i?-.082:.11,i?0:.19);p.add(g);sc([part(box,'#fff',0,-.043,0,0,0,0,[.05,.082,.105,.1,.05][i],.098,.018)],g);a.push(g);p=g}J.sc.push(a)}
 // the face
 hd.add(M([part(S,SK,0,.27,.02,0,0,0,.305,.285,.29),part(S,SK,0,.15,-.06,0,0,0,.235,.155,.205),part(S,SK,-.15,.17,-.12,0,0,0,.115,.1,.12),part(S,SK,.15,.17,-.12,0,0,0,.115,.1,.12),part(S,SK,0,.05,.0,0,0,0,.09,.1,.09),
  part(S,SK2,0,.2,-.29,-.2,0,0,.035,.034,.04),part(S,SK,0,.235,-.272,-.3,0,0,.024,.05,.03),
  part(S,'#dd8f73',-.172,.158,-.208,0,.75,0,.045,.028,.014),part(S,'#dd8f73',.172,.158,-.208,0,-.75,0,.045,.028,.014),
  ...[-1,1].flatMap(k=>[part(S,SK,k*.303,.24,.02,0,k*-.3,0,.03,.062,.045),part(S,SK2,k*.318,.24,.012,0,k*-.3,0,.018,.038,.028)]),
  part(new T.SphereGeometry(1,26,14,0,2*PI,0,PI*.5),HR_,0,.3,.035,.42,0,0,.318,.276,.305),...[-.13,-.07,-.01,.05,.11,.165].map((x,i)=>part(S,HR_,x,.43-abs(x)*.2,-.222+abs(x)*.3,.5,0,x*-1.6-.35,.05,.032,.055))]));
 J.fur=[];J.tuft=M([...[...Array(16)].map((_,i)=>{const a=i*2.4,r=.05+.2*Math.sqrt(i/16);return part(S,HR_,sin(a)*r,.565-r*r*1.35,.05+cos(a)*r,0,a,0,.075,.05,.075)})]);hd.add(J.tuft);
 J.eye=[];for(const k of[-1,1]){const e=new T.Group();e.position.set(k*.115,.268,-.2);e.rotation.set(-.04,-k*.36,0);e.scale.set(.068,.084,.06);hd.add(e);e.add(M([part(S,'#ffffff',0,0,0,0,0,0,1)]));
  const pu=new T.Group();e.add(pu);pu.add(M([part(S,'#4a2a14',-k*.06,-.02,-.44,0,0,0,.7,.72,.6),part(S,'#7a4a22',-k*.06,-.1,-.5,0,0,0,.6,.58,.56)]));const pp=M([part(S,'#120a07',-k*.06,-.02,-.78,0,0,0,.4,.44,.33)]);pu.add(pp);pu.add(new T.Mesh(merge([part(S,'#fff',-.26,.3,-1.04,0,0,0,.18,.19,.08),part(S,'#fff',.14,-.24,-1.05,0,0,0,.08,.08,.05)]),glowMat));
  const cp2=new T.SphereGeometry(1,22,10,0,2*PI,0,PI/2),lu=new T.Group(),ll=new T.Group();lu.add(M([part(cp2,SK,0,0,0,0,0,0,1.09),part(new T.TorusGeometry(1.08,.055,6,24,PI),HR_,0,.02,0,-PI/2,0,0,1)]));ll.add(M([part(cp2,SK,0,0,0,PI,0,0,1.08)]));e.add(lu,ll);J.eye.push({pu,pp,lu,ll})}
 J.br=[-1,1].map(k=>{const b=new T.Group();b.position.set(k*.115,.4,-.245);b.rotation.y=-k*.3;b.add(M([part(S,HR_,k*-.012,0,0,0,0,0,.052,.014,.016),part(S,HR_,k*.03,-.004,.008,0,k*-.3,k*-.22,.04,.01,.014)]));hd.add(b);return b});
 const mo=J.mo=new T.Group();mo.position.set(0,.118,-.262);hd.add(mo);J.sm=M([part(new T.TorusGeometry(1,.13,8,18,PI),'#7a3626',0,0,0,0,0,PI,1,1,.5)]);J.op=M([part(S,'#7c2426',0,0,0,0,0,0,1),part(S,'#fff',0,.55,-.45,0,0,0,.6,.28,.5),part(S,'#e8877c',0,-.45,-.35,0,0,0,.62,.45,.7)]);mo.add(J.sm,J.op);
 // joints the old body had; nothing hangs on them, the movement code still turns them
 J.ear=[-1,1].map(()=>[new T.Group(),new T.Group()]);J.tail=[...Array(5)].map(()=>new T.Group());
 // the cloak: folded away, it opens only when he glides
 {const w=.72,g=new T.PlaneGeometry(1,.62,18,10),p=g.attributes.position,co=new Float32Array(p.count*3),a=new T.Color('#5b3420'),b=new T.Color('#e0b04a');for(let i=0;i<p.count;i++){const t=max(0,.5-p.getY(i)/.62),x=p.getX(i);const k=abs(x)>.44||t>.94?b:a;co.set([k.r,k.g,k.b],i*3);p.setXYZ(i,x*2*lerp(.24,w,t**.8),-t*.62,.03+sin(x*14)*.02*t-x*x*.16*(1-t)*3+.05*sin(t*PI))}g.setAttribute('color',new T.BufferAttribute(co,3));g.computeVertexNormals();J.capeM=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});const m=new T.Mesh(g,J.capeM);m.castShadow=true;J.cape=new T.Group();J.cape.position.set(0,.1,.17);J.cape.add(m);J.cape.visible=false;J.cape.k=0;ch.add(J.cape)}
}
/* what he wears on his head. the first is the shemagh with its black cord */
const SHEM=()=>{const W1='#fbf6ea',RD='#b8383a',o=[],n=64,m=34,col=(u,v)=>((u+v)%4===0&&u%2===0)||(u%4===0&&v%4===2)?RD:W1;
 const quad=(f,nu,nv,ed)=>{const P_=[],C_=[],c=new T.Color();const pt=(u,v)=>f(u/nu,v/nv);for(let u=0;u<nu;u++)for(let v=0;v<nv;v++){c.set(ed&&(v>=nv-2)?RD:col(u,v));for(const[a,b]of[[0,0],[0,1],[1,0],[1,0],[0,1],[1,1]]){P_.push(...pt(u+a,v+b));C_.push(c.r,c.g,c.b)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P_,3));g.setAttribute('color',new T.Float32BufferAttribute(C_,3));return g};
 const nrm=(g,f)=>{const p=g.attributes.position,N=[];for(let i=0;i<p.count;i++){const v=new T.Vector3(...f(p.getX(i),p.getY(i),p.getZ(i))).normalize();N.push(v.x,v.y,v.z)}g.setAttribute('normal',new T.Float32BufferAttribute(N,3));return g};
 const Rm=new T.Matrix4().makeRotationX(.36),q=new T.Vector3();
 const dome=(u,v)=>{const a=u*2*PI,e=(1-v)*PI/2;q.set(sin(a)*cos(e)*.342,sin(e)*.31,cos(a)*cos(e)*.335).applyMatrix4(Rm);return[q.x,q.y+.315,q.z+.03]};
 const drape=(u,v)=>{const a=(u-.5)*4.5,s=abs(u-.5)*2,r=lerp(.343,.362,sin(v*PI))+(v>.6?(v-.6)*.09:0)+sin(a*7)*.013*v,top=lerp(.24,.4,s**1.5),bot=lerp(-.08,-.03,s);return[sin(a)*r*(1-.05*v),lerp(top,bot,v),cos(a)*r*.96+.03]};
 const g=T.mergeGeometries([nrm(quad(dome,n,16),(x,y,z)=>[x,y-.3,z-.03]),nrm(quad(drape,n,m,1),(x,y,z)=>[x+sin(Math.atan2(x,z)*7)*.0,.06,z-.03])]);
 const mt=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),G_=new T.Group(),c=new T.Mesh(g,mt);c.castShadow=true;G_.add(c);
 const tr=new T.TorusGeometry(1,.075,10,44);G_.add(M([part(tr,'#15110f',0,.454,.082,PI/2+.36,0,0,.31,.304,.3),part(tr,'#1d1815',0,.499,.099,PI/2+.36,0,0,.28,.274,.3)]));return G_};
N2.scale.setScalar(1.12);hero.add(N2);const OLDR=[H.body,H.lL,H.lR];
const HAT2={};for(const k in HATS){const c=k==='cap'?SHEM():HATS[k].clone();if(k!=='cap'){c.position.set(0,.03,.03);c.scale.set(1,1,1.02)}J.head.add(c);HAT2[k]=c}
const THB={sand:'#f6f0e2',moon:'#8fa6c9',ember:'#a8795a',dawn:'#a9c7a4'};
/* the cloak follows the glide */
const capeTick=dt=>{const c=J.cape,g=P.gl&&!G.ride?1:0;c.k+=(g-c.k)*(1-Math.exp(-(g?14:9)*dt));c.visible=c.k>.03;if(!c.visible)return;c.scale.set(.25+c.k*.95,.3+c.k*.85,1);c.rotation.x=-(.4+c.k*.95)+sin(time*17)*.05*c.k;c.rotation.z=sin(time*11)*.04*c.k};
