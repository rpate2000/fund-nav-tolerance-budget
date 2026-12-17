const assert=require('node:assert/strict'),{model,base}=require('./docs/demo.js'),r=require('./sample.json');
const holds=(p)=>model(r,p).filter(x=>x[7]!=='Clear').length;
assert.equal(holds(base),94);assert.equal(holds([0,240,1,7,0]),174);assert.equal(model(r,[2,234,2,9,2]).length,36);
assert.equal(model(r,[0,228,2,9,2]).length,0);
assert.equal(model([[240,1,1,-2,9,2,999]],base)[0][7],'Clear');
assert.equal(model([[240,1,1,0,10,0,999]],base)[0][7],'Review: gross');
assert.equal(model([[240,1,1,-3,8,1,999]],base)[0][7],'Review: net');
assert.equal(holds(base),94);
console.log('8 browser model checks passed; combined policy, scope, empty, equality, netting and reset parity.');
