// Mechanical and computing studies for the finance lessons. All dimensions
// are local. A single reversible input drives each instrument's own linkage.
const pi = Math.PI;
const both = [-1, 1];

function corners(m, x, y, z, finish = 'steel') {
  for (const i of both) for (const j of both) {
    m.cyl(i*x, j*y, z, 1.25, 1, finish, 'z', 8);
  }
}

function display(m, x, y, z, width, phase) {
  m.box(x,y,z,width,10,2,'black');
  m.box(x,y,z+1,width-3,7,1,'glass');
  for (let i = 0; i < 5; i++) {
    const h = 1.4 + (1 + Math.sin(phase + i*1.6))*2;
    m.box(x+(i-2)*(width-6)/5,y-2.8+h/2,z+1.65,(width-6)/8,h,0.5,'cyan');
  }
}

export default {
  // Opposed inboxes for receivables and payables.
  'lesson-ap-ar-invoices'(m,t) {
    m.box(0,-19,0,53,4,36,'dark');
    for (const x of both) {
      m.box(x*24,1,-7,3,41,7,'steel');
      m.box(x*24,2,-3.3,1.5,31,1,'blue');
    }
    for (const s of both) {
      const y = 1+12*s, z = (t-.5)*16*s;
      m.group(0,y,z,0,0,0,()=>{
        m.box(0,0,0,45,3,32,'blue');
        m.box(0,3,-15,44,6,2,'dark');
        for (const x of both) m.box(x*21,3,0,3,6,32,'steel');
        m.box(0,3,0,35,3,27,'white');
        m.box(-7,4.7,-9,15,.5,2,s>0?'blue':'dark');
        for (let i=0;i<4;i++) {
          m.box(-6,4.7,i*3-3,15,.5,.85,'steel');
          m.box(10,4.7,i*3-3,8,.5,.85,'dark');
        }
        m.box(0,0,16,13,3,1,s>0?'cyan':'gold');
      });
    }
  },

  // A database result set with a lifted row and a moving column selector.
  'lesson-essential-tables'(m,t) {
    m.group(0,1,0,.64,0,0,()=>{
      for (let k=0;k<3;k++) {
        m.box(0,-11+6*k,0,52,3,43,k===1?'blue':'dark');
        for (const s of both) m.box(17*s,-11+6*k,21.8,11,1,.8,'cyan');
      }
      for (let j=0;j<5;j++) for (let i=0;i<5;i++) {
        const selected = j===2;
        m.box((i-2)*9.6,4+(selected?2+8*t:0),(j-2)*7.8,8.4,3,6.6,
          selected ? 'cyan' : i===0 || j===0 ? 'blue' : (i+j)%2 ? 'white':'steel');
      }
      const x = -18+36*t;
      m.box(x,7,-21,3,7,2,'gold');
      m.box(x,7,21,3,7,2,'gold');
      m.box(x,17,0,1,1,43,'cyan');
      for (const z of both) m.box(x,12,z*21,1,10,1,'steel');
    });
  },

  // The universal journal is the common core of the FI landscape.
  'lesson-fi-landscape'(m,t) {
    m.group(0,-3,0,.68,-.1,0,()=>{
      m.box(0,0,0,54,2,48,'dark');
      for (const i of both) for (const j of both) m.ring(24*i,1,21*j,1.8,.8,1,'gold');
      m.box(-4,2,-3,26,2,25,'steel');
      for (let j=0;j<7;j++) {
        m.box(-4,1.2,-11+2.7*j,42,.5,.8,'gold');
        m.box(-13+3*j,1.2,2,.8,.6,35,'cyan');
      }
      for (let i=0;i<3;i++) {
        m.box(15+i*4,3,-2,3,4,30,'black');
        m.box(15+i*4,6,-2,2,8,28,i===1?'cyan':'blue');
        m.box(-6,2,13+i*4,24,2,2.4,'white');
      }
      for (let i=0;i<5;i++) {
        m.cyl(-22,4,-11+6*i,2.3,6,'steel');
        m.cyl(-22,7,-11+6*i,1.8,.6,'black');
      }
      for (let i=0;i<3;i++) {
        m.box(-12+7*i,2,-20,6,2,4,'black');
        m.box(-12+7*i,3.2,-20,4,.5,1,'gold');
      }
      m.group(-4,5+9*t,-3,0,0,0,()=>{
        m.box(0,0,0,22,3,22,'blue');
        m.box(0,2,0,17,2,17,'white');
        for (let i=-3;i<=3;i++) m.box(0,3.5,i*2.2,15,1.5,1.3,'steel');
      });
    });
  },

  // Clearing reader. The coded slip passes between the two rubber rollers.
  'lesson-payments-clearing'(m,t) {
    m.box(0,-12,0,53,17,29,'dark');
    m.box(0,-19,0,56,3,31,'steel');
    m.box(0,-5,0,50,4,27,'blue');
    const z=14-22*t;
    m.box(0,1,z,35,1,29,'white');
    m.box(0,1.65,z+6,28,.4,3,'blue');
    for(let i=0;i<11;i++) m.box(i*2.4-12,1.6,z+10,i%3?1:2,.3,3,'black');
    for(const side of both) {
      m.box(22*side,2,-2,7,14,17,'white');
      m.cyl(26*side,5,-2,3,2,'blue','x');
      for(const a of both) m.cyl(side*10,1+a*4,-2,3.5,11,'black','x');
    }
    m.cyl(0,5,-2,1.5,46,'steel','x');
    m.box(0,6,4,38,4,3,'dark');
    m.box(0,4,4,33,1,2,'cyan');
    for(let i=0;i<5;i++) m.box(-19+4*i,-12,15,2,3,1,i<2+3*t?'cyan':'steel');
    m.box(13,-12,15,15,4,2,'black');
  },

  // One input packet, three different segment routes.
  'lesson-segment-derivation'(m,t) {
    m.group(0,0,0,-.16,.16,0,()=>{
      m.box(0,0,0,60,46,4,'dark');
      corners(m,27,20,2.4);
      m.box(-22,0,5,8,12,6,'steel');
      m.box(-22,0,8.5,5,5,1,'cyan');
      m.box(-13,0,4,10,2,2,'cyan');
      m.box(-5,0,5,14,19,6,'blue');
      for(let k=-3;k<=3;k++) for(const s of both) m.box(-5+s*7,k*2.4,6,3,1,2,'gold');
      m.box(-5,0,8.5,9,13,1.4,'steel');
      for(let i=-1;i<=1;i++){
        const color = i===1 ? 'cyan':'steel';
        m.rod(4,5*i,4,12,14*i,4,1.2,color);
        m.box(16,14*i,4,10,2,2,color);
        m.box(22,14*i,5,9,9,6,i===1?'blue':'white');
        m.box(22,14*i,8,5,2,1,color);
      }
      const p = t*3;
      m.box(4+Math.min(p,1)*8+Math.max(0,p-1)*5,5+Math.min(p,1)*9,7,4,4,4,'gold');
    });
  },

  // A keyed foundation assembled from interlocking tax-code blocks.
  'lesson-tax-foundations'(m,t) {
    m.box(0,-18,0,52,4,32,'steel');
    m.box(0,-15,0,49,2,28,'dark');
    for(let j=0;j<3;j++) for(let k=0;k<3-j;k++){
      const x=(k-1+j*.5)*16, y=-9+j*(12+t*4);
      m.box(x,y,0,15,10,23,['blue','white','blue'][j]);
      m.box(x,y,12,10,4,1,'dark');
      m.box(x-1,y,12.7,6,1.4,.6,'cyan');
      for(const s of both) m.cyl(x,y+6,s*5,3.1,2,'steel');
    }
    for(const s of both) m.box(s*23,-18,16.5,4,2,1,'cyan');
  },

  // Switch points direct the shuttle to the selected track.
  'lesson-tax-process-map'(m,t) {
    m.group(0,0,0,.55,-.23,0,()=>{
      for(let i=0;i<9;i++) {
        const z=24-6*i, length=16+Math.max(0,-z)*1.5;
        m.box(0,-3,z,length,3,3,'dark');
      }
      for(const x of both){
        m.box(x*4,0,13,2.2,3,29,'steel');
        for (const s of both) m.rod(x*4,0,0,x*4+s*18,0,-24,1.5,s===1?'cyan':'steel');
      }
      for (const s of both) {
        m.box(18*s,2,-24,12,4,3,'steel');
        m.cyl(23*s,6,-24,.9,10,'dark');
        m.box(23*s,11,-24,4,7,3,'dark');
        m.cyl(23*s,11,-22,1.4,1,s===1?'green':'gold','z');
      }
      const p=40*t-18;
      m.group(Math.max(0,p)*.6,5,-p+Math.max(0,p)*.2,0,-.64*Math.max(0,Math.min(1,(p+4)/8)),0,()=>{
        m.box(0,0,0,13,6,14,'blue');
        m.box(0,4,0,10,3,9,'white');
        m.box(0,4,5,8,2,1,'glass');
        for(const i of both) for(const j of both) m.cyl(i*5,-2,j*4,2.4,3,'black','x');
      });
    });
  },

  // Linked drums turn at different rates for LC1, LC2 and LC3.
  'lesson-three-currencies'(m,t) {
    m.box(0,-16,0,60,5,24,'dark');
    for(const s of both){
      m.box(27*s,-4,0,4,24,18,'white');
      m.cyl(27*s,5,0,9,4.5,'steel','x');
      m.cyl(30*s,5,0,5,4,'blue','x');
    }
    m.cyl(0,5,0,4,64,'steel','x');
    for(let i=-1;i<=1;i++) {
      const x = i*16;
      m.group(x,5,0,t*[3.6,1.8,.9][i+1],0,0,()=>{
        m.cyl(0,0,0,14,14,'blue','x',12);
        for (const s of both) m.cyl(6*s,0,0,14.6,1.5,'steel','x');
        for(let k=0;k<12;k++) {
          m.group(0,0,0,k*pi/6,0,0,()=>{
            m.box(0,0,14.2,k%3===0?9:5,k===1?4:1.6,1,k===1?'cyan':'white');
          });
        }
      });
      m.box(x,-16,12.5,11,2,1,['cyan','gold','green'][i+1]);
    }
    m.box(0,6,16,56,1,1,'gold');
    for(const s of both) m.box(27*s,6,12,2,2,10,'dark');
  },

  // A vernier carriage measures the tolerance of the test specimen.
  'lesson-validate-tax-posting'(m,t) {
    m.group(0,0,0,-.2,.05,.42,()=>{
      m.box(0,5,0,70,7,5,'steel');
      m.box(33,5,0,3,8,6,'blue');
      for(let i=0;i<25;i++) m.box(-18+2*i,7,2.7,.6,i%5===0?3:1.7,.6,'dark');
      m.box(-29,-3,0,8,25,6,'white');
      m.box(-29,13,0,5,13,5,'steel');
      m.box(-26,-13,0,3,12,5,'steel');
      m.box(-18,-10,0,13,11,7,'blue');
      m.cyl(-18,-10,4,3.4,1,'cyan','z');
      m.group(-7+17*t,5,0,0,0,0,()=>{
        m.box(0,0,0,18,12,10,'blue');
        m.box(0,0,5,14,7,1,'black');
        for(let i=-2;i<=2;i++) m.box(i*2,0,5.8,1,4-i%2,.6,'cyan');
        m.box(-1,9,0,5,11,5,'white');
        m.box(-1,-13,0,7,17,6,'white');
        m.box(-3,-18,0,3,12,5,'steel');
        m.cyl(7,-7,0,3,7,'steel','z');
        m.cyl(7,-7,4,2,1,'gold','z');
      });
    });
  },

  // Pulley ratio is fixed by the two pitch radii. The belt is tangent to both wheels.
  'lesson-vat-engine'(m,t) {
    m.box(0,-19,-4,54,5,17,'dark');
    for (const x of [-10,22]) {
      m.box(x,-6,-6,8,24,8,'white');
      m.cyl(x,3,-4,5,20,'steel','z');
    }
    for (const [x,r] of [[-10,18],[22,8]]) {
      m.group(x,3,4,0,0,5*t*18/r,()=>{
        m.ring(0,0,0,r,r*.73,6,'blue','z');
        m.ring(0,0,3,r*.96,r*.86,1,'steel','z');
        for(let i=0;i<6;i++) {
          const a=i*pi/3, c=Math.cos(a), s=Math.sin(a);
          m.rod(0,0,0,c*r*.8,s*r*.8,0,r*.087,'steel');
          m.cyl(c*r*.85,s*r*.85,3.8,r*.052,1,i?'dark':'gold','z',8);
        }
        m.cyl(0,0,1,r*.28,7,'dark','z');
        m.cyl(0,0,5,r*.18,1.4,'cyan','z',6);
      });
    }
    const a=10/32, b=Math.sqrt(1-a*a);
    for(const side of both) m.rod(-10+18*a,3+side*18*b,4,22+8*a,3+side*8*b,4,1.2,'black');
  },

  // Posting tablet with a stylus checking the active journal line.
  'fi-document-simulator'(m,t) {
    m.group(0,0,0,-.28,.13,.12,()=>{
      m.box(0,0,0,44,57,5,'steel');
      m.box(0,0,2.3,42,55,2,'black');
      m.box(0,1,3.4,37,47,1,'white');
      m.box(0,21,4,36,6,.5,'blue');
      m.box(-7,21,4.5,15,2,.5,'cyan');
      m.cyl(0,-25,3.6,1.7,.8,'steel','z');
      const row=Math.round(4*t);
      for(let i=0;i<5;i++){
        const y=12-i*6;
        m.box(-13,y,4,3,3,.6,i<=row?'blue':'steel');
        m.box(-2,y,4,13,1.5,.6,'dark');
        m.box(11,y,4,7,1.5,.6,i===row?'blue':'dark');
      }
      m.box(0,-18,4,30,1,.5,'blue');
      const y=12-24*t;
      m.rod(15,y,4,18,y+3,7,1,'gold');
      m.rod(18,y+3,7,29,y+15,19,2,'blue');
      m.ball(29,y+15,19,2.2,'steel');
    });
  },

  // Four independent configuration channels.
  'fico-config-simulator'(m,t) {
    m.group(0,0,0,-.52,0,0,()=>{
      m.box(0,0,0,52,46,11,'dark');
      for(const s of both) m.box(s*25,0,2,3,47,11,'steel');
      for(let i=0;i<4;i++){
        const x=i*11-16.5, a=2.5*t+1.5*i;
        m.box(x,-4,6,2,27,1,'black');
        for(let j=-2;j<=2;j++) m.box(x-3.5,-4+j*6,6,j===0?3:1.6,.8,.6,'steel');
        const y=10*Math.sin(a)-4;
        m.box(x,y,8,8,6,4,i===1?'blue':'white');
        m.box(x,y,10.3,7,.8,.6,i===1?'cyan':'dark');
        m.cyl(x,15,7,4,3,'blue','z');
        m.cyl(x,15,10,3.2,4,'steel','z');
        m.box(x+2*Math.cos(a),15+2*Math.sin(a),12.5,1.5,1.5,1,'black');
        m.box(x,-20,6,6,2,1,y>0?'green':'cyan');
      }
    });
  },

  // Removable controller cards slide into a common modular chassis.
  'finance-functional-module'(m,t) {
    for(const s of both){
      m.box(0,s*18,-4,49,4,29,'dark');
      m.box(23*s,0,-4,3,34,29,'steel');
    }
    m.box(0,0,-17,44,34,3,'blue');
    for(let i=0;i<6;i++) {
      m.box(24.5,10-i*2.6,-5,1,1.3,16,'black');
      m.box(i*4-10,20,-6,2,1,15,'black');
    }
    for(let k=0;k<4;k++){
      const x=k*10-15, z=k===2?5+14*t:0;
      m.box(x,0,z-5,8,29,24,'dark');
      m.box(x,0,z+8,9,31,3,k===2?'blue':'white');
      m.box(x,5,z+10,5,12,1,'black');
      for(let i=0;i<3;i++) m.box(x,i*3+2,z+10.8,3,1.4,.6,i===0?'green':'cyan');
      m.box(x,-9,z+12,2,7,2,'steel');
      for(const side of both) m.box(x,-9+side*3,z+11,2,2,4,'steel');
    }
  },

  // T-code index with stepped dividers and a rising lookup card.
  'glossary'(m,t) {
    m.box(0,-11,0,46,21,36,'blue');
    m.box(0,0,0,47,3,37,'dark');
    for (const side of both) {
      m.box(side*21,-11,18,3,21,1,'steel');
      m.cyl(side*17,-9,18.5,1.4,1,'steel','z',8);
    }
    m.box(0,-9,18,22,10,3,'steel');
    m.box(0,-9,20,18,7,1,'white');
    m.box(0,-9,21,12,2,1,'dark');
    for(let i=0;i<6;i++) {
      const z = (i-2.5)*5;
      const y = i===3 ? 11+8*t : 3-i*.9;
      m.box(0,y,z,39,25,2,i%2===0?'steel':'white');
      m.box(i*6-15,y+13,z,7,4,2,i===3?'cyan':'blue');
      if (i===3) {
        m.box(-9,y+7,z+1.3,13,3,.5,'blue');
        for(let j=0;j<3;j++) m.box(-3,y+2-j*3,z+1.3,25,1,.5,'dark');
      }
    }
  },

  // A handheld meter changes range while its bar readout responds.
  'metrics'(m,t) {
    m.group(-4,0,0,-.18,.14,-.12,()=>{
      m.box(0,0,0,37,54,12,'blue');
      m.box(0,0,6,33,50,3,'dark');
      display(m,0,16,8,28,t*5);
      m.cyl(0,-3,8,11,2,'steel','z');
      for(let i=0;i<12;i++) m.group(0,-3,0,0,0,i*pi/6,()=>{
        m.box(0,9,9,.9,2,1,'black');
      });
      m.group(0,-3,0,0,0,1.2-2.5*t,()=>{
        m.cyl(0,0,10,7.4,4,'black','z');
        m.box(0,0,13,5,13,3,'blue');
        m.box(0,4.5,15,3,2,1,'cyan');
      });
      for(const x of both) {
        m.ring(x*8,-19,9,3.6,2,3,x>0?'red':'steel','z');
        m.cyl(x*8,-19,8,2,1,'black','z');
      }
      m.cyl(8,-19,12,2.1,5,'red','z');
      m.rod(8,-19,14,8,-27,14,1.1,'red');
      m.rod(8,-27,14,15,-30,11,1.1,'red');
      m.rod(15,-30,11,23,-25,4,1.1,'red');
      m.rod(23,-25,4,23,-20,4,1.1,'red');
      m.rod(23,-20,4,23,7,4,2.2,'red');
      m.cyl(23,7,4,3,3,'dark');
      m.cyl(23,14,4,1,12,'steel');
    });
  },

  // Forensic review of a filing under the inspection microscope.
  'oman-vat-report-case-study'(m,t) {
    m.box(0,-23,0,38,6,30,'dark');
    m.box(0,-20,0,36,3,28,'white');
    m.cyl(0,-17,4,5,3,'blue');
    m.cyl(0,-15,4,3,1,'cyan');
    m.rod(-12,-19,-8,-14,13,-8,4,'steel');
    m.rod(-14,13,-8,0,19,3,4,'steel');
    m.cyl(-14,6,-6,6,10,'blue','z');
    m.cyl(-14,6,0,4,3,'dark','z');
    m.box(-2,-9,0,32,3,22,'dark');
    m.box(-2+4*t,-7,4,17,1,8,'glass');
    m.cyl(0,-6,4,2,1,'cyan');
    m.group(0,11-4*t,4,0,0,0,()=>{
      m.cyl(0,5,0,6,18,'white');
      m.cyl(0,-4,0,7,3,'blue');
      m.cyl(0,-8,0,3.3,6,'steel');
      m.cyl(0,-11,0,3.5,2,'dark');
      m.rod(0,11,0,8,17,0,4.5,'steel');
      m.rod(8,17,0,11,19,0,5.5,'black');
      m.rod(11,19,0,12,19.7,0,3,'glass');
    });
  },

  // The answer pad depresses one mechanical key while the others spring up.
  'quiz'(m,t) {
    m.group(0,0,0,-.45,.1,-.12,()=>{
      m.box(0,0,0,47,48,11,'steel');
      m.box(0,0,5,45,46,5,'dark');
      corners(m,20,20,8);
      for(let i=0;i<4;i++) {
        const x=i%2?9:-9, y=i<2?9:-9, z=i===2?15-3*t:15;
        m.box(x,y,8,17,17,2,i===2?'cyan':'black');
        m.box(x,y,10,9,9,5,'steel');
        m.box(x,y,z,15,15,5,i===2?'blue':'white');
        for(let k=0;k<=i;k++) m.box(x+(k-i/2)*2.6,y,z+2.7,1.4,6,.6,i===2?'cyan':'dark');
      }
      for(let j=0;j<5;j++) m.box(j*5-10,20,8,3,2,1,j<1+4*t?'cyan':'steel');
    });
  },

  // A surveying instrument establishes a course across the learning track.
  'sap-expert-track'(m,t) {
    for(let i=0;i<3;i++) {
      m.group(0,0,0,0,2*pi*i/3,0,()=>{
        m.rod(0,-1,6,0,-26,20,2.2,'steel');
        m.rod(0,-1,6,0,-15,14,3.2,'blue');
        m.cyl(0,-26,20,3,3,'black');
      });
    }
    m.cyl(0,-1,0,12,4,'dark');
    m.cyl(0,2,0,10,3,'steel');
    m.group(0,4,0,0,1.3*t-.4,0,()=>{
      m.box(0,1,0,25,4,14,'blue');
      for(const x of both) {
        m.box(x*10,9,0,4,16,13,'white');
        m.cyl(x*12,14,0,5,4,'dark','x');
        m.cyl(x*14,14,0,3,2,'blue','x');
      }
      m.group(0,14,0,.2-.4*t,0,0,()=>{
        m.cyl(0,0,0,7,21,'blue','z');
        m.cyl(0,0,11,7.5,6,'steel','z');
        m.ring(0,0,14,7.5,5.5,2,'black','z');
        m.cyl(0,0,14,5.5,1,'glass','z');
        m.ring(0,0,14.6,4.5,4,.5,'blue','z');
        m.cyl(-1.7,2,15,.9,.5,'cyan','z');
        m.cyl(0,0,-13,4,6,'black','z');
      });
    });
  },

  // Cutaway slider crank. Solve the piston position from the fixed rod length.
  'sap-tax-machine'(m,t) {
    const a=1.7*pi*t+.22, x=8*Math.cos(a), y=-15+8*Math.sin(a);
    const pin=y+Math.sqrt(21*21-x*x);
    m.box(0,-29,-2,38,4,23,'dark');
    for(const s of both) {
      m.box(14*s,-11,-4,5,32,9,'steel');
      m.box(11.5*s,10,0,4,29,13,'blue');
      for(let i=0;i<5;i++) m.box(13*s,6+4*i,0,7,1.5,15,'steel');
    }
    m.box(0,26,0,34,4,17,'white');
    for(const x of both) m.cyl(11*x,29,0,2.2,2,'dark','y',6);
    m.cyl(0,30,0,3.5,5,'blue');
    m.cyl(0,-15,-3,12,7,'blue','z');
    m.ring(0,-15,1,12,10,1,'steel','z');
    m.rod(0,-15,1,x,y,1,3,'steel');
    m.rod(x,y,4,0,pin,4,2.6,'white');
    m.box(0,pin+2,0,18,10,11,'steel');
    m.box(0,pin+5,0,18.5,1.4,11.5,'black');
    m.box(0,pin+7,0,18.5,1.2,11.5,'cyan');
    for(const [u,v] of [[x,y],[0,pin]]) {
      m.cyl(u,v,6,4,4,'dark','z');
      m.cyl(u,v,8,2.4,1,'gold','z',6);
    }
  }
};
