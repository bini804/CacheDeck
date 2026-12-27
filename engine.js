'use strict';
function parse(text) {
  const pages=text.trim().split(/[\s,]+/).filter(Boolean);
  if(!pages.length||pages.length>250||pages.some(p=>!/^[A-Za-z0-9_-]{1,5}$/.test(p)))
    throw Error('Enter 1–250 page IDs of 1–5 letters, digits, dashes or underscores.');
  return pages;
}
// Precompute the next reference after each request for the offline oracle.
function future(pages) {
  const next=new Map(),positions=[];
  for(let i=pages.length-1;i>=0;i--) {
    positions[i]=next.has(pages[i])?next.get(pages[i]):pages.length;
    next.set(pages[i],i);
  }
  return positions;
}
function simulate(pages,size,policy) {
  if(!Number.isInteger(size)||size<1||size>10||!['FIFO','LRU','OPT'].includes(policy)||!pages.length)
    throw Error('Choose a valid policy, reference string and 1–10 slots.');
  const ahead=future(pages),slots=Array(size).fill(null),seen=new Set();
  const priority=s=>policy==='FIFO'?s.loaded:policy==='LRU'?s.used:-s.next;
  let hits=0,cold=0;
  const frames=pages.map((page,i)=>{
    let slot=slots.findIndex(s=>s&&s.page===page);
    const hit=slot!==-1;
    let evicted=null;
    if(hit) {
      hits++;
      slots[slot].used=i;
      slots[slot].next=ahead[i];
    } else {
      if(!seen.has(page)) cold++;
      slot=slots.indexOf(null);
      if(slot===-1) {
        // Smallest priority wins. Equal priorities favor the first slot.
        slot=0;
        for(let j=1;j<size;j++) if(priority(slots[j])<priority(slots[slot])) slot=j;
        evicted=slots[slot].page;
      }
      slots[slot]={page,loaded:i,used:i,next:ahead[i]};
    }
    seen.add(page);
    return {page,hit,evicted,slot,contents:slots.map(s=>s?s.page:null)};
  });
  return {policy,size,hits,cold,misses:pages.length-hits,frames};
}

function compare(text,size) {
  const pages=parse(text);
  return ['FIFO','LRU','OPT'].map(policy=>{
    const run=simulate(pages,size,policy);
    run.curve=Array.from({length:10},(_,i)=>simulate(pages,i+1,policy).misses);
    return run;
  });
}
if(typeof module!=='undefined') module.exports={parse,simulate,compare};
