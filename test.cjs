const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,simulate,compare}=require('./engine.js');
const sample='1 2 3 4 1 2 5 1 2 3 4 5';
test('classic Belady anomaly',()=>assert.deepEqual(compare(sample,3)[0].curve.slice(2,4),[9,10]));
test('offline oracle',()=>assert.equal(compare(sample,3)[2].misses,7));
test('hits refresh only LRU order',()=>{
  const [fifo,lru]=compare('a b a c',2);
  assert.equal(fifo.frames[3].evicted,'a');
  assert.equal(lru.frames[3].evicted,'b');
});
test('independent snapshots',()=>assert.deepEqual(compare('1,2,3',2)[0].frames[0].contents,['1',null]));
test('one repeated page',()=>assert.ok(compare('x x x',1).every(p=>p.hits===2&&p.cold===1)));
test('invalid inputs',()=>{
  assert.throws(()=>parse(''));
  assert.throws(()=>parse('<script>'));
  assert.throws(()=>compare('x y',0));
});
test('enough space eliminates repeat misses',()=>assert.ok(compare(sample,5).every(p=>p.misses===5)));
test('OPT matches exhaustive victim choices on every length-five ternary trace',()=>{
  function cost([p,...rest],slots) {
    if(!p) return 0;
    if(slots.includes(p)) return cost(rest,slots);
    if(slots.length<2) return 1+cost(rest,slots.concat(p));
    return 1+Math.min(cost(rest,[p,slots[1]]),cost(rest,[slots[0],p]));
  }
  for(let i=0;i<243;i++){
    const seq=i.toString(3).padStart(5,'0').split('');
    assert.equal(simulate(seq,2,'OPT').misses,cost(seq,[]));
  }
});
