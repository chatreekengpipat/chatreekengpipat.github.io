/* Energy, automotive and ERP project studies. The small mechanisms illustrate
   the subject of each page, independent of the interactive SAP diagrams. */
const tau=2*Math.PI;
const {sin,cos}=Math;
const sides=[-1,1];
export default {
  // Pumpjack. The crank pin and the walking beam are connected by a fixed
  // length pitman. Solve the triangle instead of stretching a connecting rod.
  'fi-tax-consultant-scope'({box,cyl,group,rod,ring},t) {
    const pinX=-21+7.5*cos(tau*t), pinY=-13+7.5*sin(tau*t);
    const dy=12-pinY, span=Math.hypot(pinX,dy);
    const theta=Math.atan2(dy,-pinX)-Math.acos((span*span+22*22-25*25)/(44*span));
    const headY=12+28*theta;
    box(-2,-26,0,71,4,20,'dark');
    box(-2,-23.5,0,66,1,18,'steel');
    box(-22,-20,0,20,6,13,'blue');
    cyl(-21,-13,0,9,12,'dark','z');
    for(const s of sides){
      const z=7*s;
      for(const k of sides){
        rod(k*10,-23,z,0,12,z,1.8,'steel');
        box(k*10,-22,z,7,2,4,'blue');
      }
      rod(-7,-12,z,7,-12,z,1,'dark');
      rod(-4.2,-2,z,4.2,-2,z,.9,'blue');
      cyl(-21,-13,z,8.3,2,'steel','z');
      cyl(-21,-13,s*8.5,6.5,1.5,'blue','z');
      rod(-21,-13,s*10,pinX,pinY,s*10,1.8,'dark');
      cyl(-21,-13,s*11,2.6,2,'white','z',8);
      rod(pinX,pinY,s*10,-22*cos(theta),12-22*sin(theta),s*10,1.2,'white');
      cyl(pinX,pinY,s*10,2.5,4,'gold','z');
      rod(28,headY,s*3,28,headY-12,0,.45,'dark');
    }
    group(0,12,0,0,0,theta,()=>{
      box(0,0,0,50,5,8,'blue');
      for(const s of sides)box(0,s*2.6,0,50,1,10,'white');
      for(const x of [-22,0]){
        cyl(x,0,0,3.4,22,'dark','z');
        ring(x,0,11.3,3,1.7,1,'steel','z');
        cyl(x,0,12,1.6,1.5,'cyan','z');
      }
      for(let i=-3;i<=3;i++){
        group(0,0,0,0,0,i*.115,()=>box(25,0,0,6,3.6,9,'blue'));
      }
      for(const z of [-4.6,4.6])for(const y of [-9,9])rod(19,0,z,24,y,z,.9,'steel');
    });
    cyl(28,-19,0,3.5,9,'blue');
    for(const y of [-22,-15])cyl(28,y,0,4.7,1.8,'steel');
    rod(28,-17,0,28,headY-12,0,1.15,'steel');
    cyl(28,headY-12,0,2.3,2.5,'gold');
  },

  // Motor with exposed windings and a spinning, ventilated brake disc.
  muvmi({box,cyl,group,ring},t) {
    cyl(0,0,-11,26,23,'dark','z',48);
    for(let i=0;i<5;i++)ring(0,0,-20+4*i,27,25,1.8,'steel','z',48);
    ring(0,0,1,26,19,4,'blue','z',48);
    for(let i=0;i<12;i++){
      group(0,0,0,0,0,i*tau/12,()=>{
        box(0,16,1,6,6,10,'gold');
        cyl(0,22.5,4,1.35,2.5,'white','z',8);
      });
    }
    cyl(0,0,6,6,38,'steel','z');
    group(0,0,16,0,0,tau*t,()=>{
      ring(0,0,0,25,12,3,'steel','z',48);
      ring(0,0,0,13,6,7,'blue','z');
      for(let i=0;i<16;i++){
        group(0,0,0,0,0,i*tau/16,()=>{
          cyl(0,21,1.5,1.25,.35,'black','z',10);
          if(i%2===0)cyl(0,9.7,4,1.5,1.5,'white','z',6);
        });
      }
    });
    box(-23,2,16,9,21,13,'blue');
    box(-23,2,23,6,13,1,'cyan');
    box(0,28,-11,18,7,14,'dark');
    for(const x of [-5,0,5])cyl(x,28,-2,1.8,6,'gold','z');
  },

  // Automated stock retrieval in a three-bay warehouse.
  project1({box,rod,cyl},t) {
    box(0,-27,0,70,3,32,'dark');
    for(const x of [-30,-10,10,30])for(const z of [-12,1]){
      box(x,0,z,2,54,2,'blue');
      box(x,-24,z,4,4,4,'steel');
    }
    for(const y of [-20,-4,12,27])box(0,y,-5,64,2,16,'steel');
    for(const y of [-20,-4,12])for(const x of [-20,0,20]){
      if(y===-4 && x===0)continue;
      box(x,y+6,-5,15,10,11,x===20?'white':'gold');
      box(x,y+6,1,2,10,1,'dark');
      box(x-4,y+7,1,4,3,1,'white');
    }
    const x=-20+40*t, y=-16+24*t;
    rod(-32,-23,12,32,-23,12,1.2,'steel');
    box(x,0,8,3,49,3,'dark');
    box(x,y,13,19,2,12,'blue');
    box(x,y+6,13,14,10,10,'white');
    box(x,y+6,18,9,3,1,'cyan');
    for(const i of sides)cyl(x+i*5,-23,13,2.7,4,'blue','z');
  },

  // Paired logarithmic scales and a separate indexing cursor.
  project2({box,cyl,group},t) {
    group(0,0,0,0,0,.38,()=>{
      box(0,0,0,78,29,6,'dark');
      for(const s of sides) {
        box(0,10*s,3,76,8,3,'white');
        for(let i=1;i<=20;i++){
          const x=66*Math.log(i)/Math.log(20)-33;
          const h=i%5===0?6:3;
          box(x,(6+h/2)*s,4.6,.57,h,.4,'dark');
        }
      }
      const slide=9*t-4;
      box(slide,0,3,73,10,4,'blue');
      for(let i=1;i<=20;i++)box(slide+64*Math.log(i)/Math.log(20)-32,2,5,.55,i%5===0?6:3,.5,'white');
      const x=34*t-17;
      for(const s of sides){
        box(x,14*s,7,17,5,5,'steel');
        box(x+s*7,0,7,2,28,2,'steel');
        cyl(x+5*s,14,10,1.5,2,'black','z',8);
      }
      box(x,0,7,.9,23,.5,'cyan');
    });
  },

  // Membership card sliding across a contactless reader.
  project3({box,group,cyl,rod},t) {
    box(0,-11,0,42,41,16,'dark');
    box(0,-10,8,39,40,4,'white');
    box(0,1,10,32,11,2,'glass');
    for(let i=0;i<5;i++)box(-12+i*6,1,11,4,5,1,i/5<=t?'cyan':'dark');
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(8*j-12,-9-7*i,11,6,5,3,j===3?'blue':'steel');
    box(0,10,0,38,3,6,'black');
    group(11-13*t,26-10*t,0,0,0,.08*(1-t),()=>{
      box(0,0,0,35,21,1.6,'blue');
      box(-10,2,1,7,6,1,'gold');
      for(let j=0;j<10;j++){
        const p=i=>{const a=i*tau/10,r=i%2?3.3:7;return [6+r*sin(a),1+r*cos(a),1.4]};
        rod(...p(j),...p(j+1),.87,'white');
      }
    });
    for(const x of [-18,18])cyl(x,-30,10,1,1,'steel','z');
  },

  // Seven independently sampled channels for STEM portfolio tracking.
  project4({box,cyl,rod},t) {
    box(0,-24,0,66,7,35,'dark');
    box(0,-20,0,64,2,34,'steel');
    box(0,0,-15,64,45,3,'glass');
    for(let y=-12;y<=20;y+=8)box(0,y,-13,60,.45,.5,'steel');
    const values=[.33,.58,.84,.49,.9,.65,.76];
    let previous;
    values.forEach((v,i)=>{
      const x=(i-3)*8, h=5+v*(25+12*sin(t*Math.PI+i*.35));
      box(x,h/2-19,0,6,h,12,i%2?'blue':'white');
      box(x,h-19,0,6,1,12,'cyan');
      const p=[x,h-12,9];
      if(previous)rod(...previous,...p,.7,'gold');
      cyl(...p,1.6,2,'gold','z');
      previous=p;
    });
  },

  // A crossed-link assist table. Slide travel follows the fixed link length.
  project5({box,cyl,rod},t) {
    const height=15+24*t, a=Math.sqrt(46*46-height*height)/2, y=-21+height;
    box(0,-24,0,58,5,30,'dark');
    for(const s of sides) {
      for(const k of sides) {
        const z=s*(10+1.5*k);
        rod(-a*k,-21,z,a*k,y,z,2.2,k===1?'blue':'steel');
        for(const [u,v] of [[-a*k,-21],[a*k,y]])cyl(u,v,s*11,3,6,'steel','z');
        cyl(k*22,-28,s*11,4,5,'black','z');
        cyl(k*22,-28,s*14,2.4,1,'steel','z');
      }
      cyl(0,-21+height/2,s*11,3.5,6,'dark','z');
      cyl(0,-21+height/2,s*14,2,1,'gold','z');
    }
    box(0,y+2,0,58,4,30,'blue');
    box(0,y+5,0,54,2,28,'white');
    box(0,y+10,0,32,8,19,'dark');
    for(const x of [-10,0,10])box(x,y+15,0,7,3,14,'steel');
  },

  // Rotating optical head over a stationary LiDAR base.
  'senior-project'({box,cyl,ring,group,rod},t) {
    cyl(0,-20,0,26,6,'steel','y',48);
    cyl(0,-14,0,21,6,'dark');
    ring(0,-10,0,20,14,2,'cyan');
    for(let i=0;i<8;i++)cyl(23*cos(i*tau/8),-17,23*sin(i*tau/8),1.5,2,'black','y',8);
    group(0,0,0,0,tau*t,0,()=>{
      cyl(0,3,0,19,24,'glass','y',48);
      cyl(0,16,0,20,4,'white','y',48);
      cyl(0,19,0,16,2,'blue');
      for(let i=0;i<6;i++)group(0,0,0,0,tau*i/6,0,()=>{
        box(0,3,19,5,18,2,'dark');
        for(const y of [-2,3,8])cyl(0,y,20,1.8,2,'cyan','z',12);
      });
      for(const y of [-6,0,6])rod(0,3+y,20,0,3+2*y,39,.52,'cyan');
    });
  }
};
