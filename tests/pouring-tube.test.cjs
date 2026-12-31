const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const engine = Function(core+';return DS;')();

test('a narrow 60 mm pouring tube retains a flat end at maximum body draft', () => {
  const p = {...engine.defaults('jiaozi'), draft:5, spareD:5, spareLen:60, pour:true};
  const m = engine.build(p,{h:.4});
  const i = m.info;
  let low=Infinity, area=0;
  for(let v=2; v<m.pos.length; v+=3) low=Math.min(low,m.pos[v]);
  for(let k=0;k<m.idx.length;k+=3) {
    const a=m.idx[k]*3,b=m.idx[k+1]*3,c=m.idx[k+2]*3,p=m.pos;
    if(Math.max(p[a+2],p[b+2],p[c+2])<low+.25)area+=Math.abs((p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]))/2;
  }
  assert.ok(Math.abs(low+60)<.65,'end at '+low);
  assert.ok(area>2, 'tip area '+area);
  assert.equal(i.open,0);
  assert.equal(i.catches,0);
  assert.ok((i.spare?.tip ?? i.tipD) >= p.spareD * .69);
  p.pour=false;
  const clean = engine.build(p,{h:.4});
  assert.equal(clean.info.spare?.tip ?? clean.info.tipD ?? 0,0);
  assert.equal(clean.info.open,0);
});

test('soup dumpling edges are shared by two triangles',()=>{
  const m=engine.build({...engine.defaults('xlb'),pour:false},{h:.35});
  const edges=new Map(), n=m.pos.length/3;
  for(let i=0; i<m.idx.length; i+=3)for(let j=0;j<3;j++){
    const a=m.idx[i+j],b=m.idx[i+(j+1)%3],key=Math.min(a,b)*n+Math.max(a,b);
    edges.set(key,(edges.get(key)||0)+1);
  }
  for(const val of edges.values())assert.equal(val,2);
});

