import assert from 'node:assert/strict';
import { merge, applyShelf } from '../dist/merge.js';
const initial = { version: 1, fields: {}, questions: [] };
const one = { ...initial, fields: { 'rating:01': { at: 10, value: 4 } },
  questions: [{ id: 'a', title: '为什么', versions: [{ date:'2026-01-01', text:'甲' }] }] };
const two = { ...initial, fields: { 'rating:01': { at: 11, value: null }, 'status:01': {at: 9, value:'read'} },
  questions: [{ id: 'b', title: '为什么', versions: [{ date:'2026-02-01', text:'乙' }] }] };
const combined = merge(one,two);
assert.equal(combined.questions[0].versions.length,2);
assert.deepEqual(merge(combined,one),combined);
assert.equal(combined.fields['rating:01'].value,null);
const shelf=applyShelf({topics:[],read:[],wishlist:[{id:'01',rating:4}]},combined);
assert.equal(shelf.read[0].rating,null);
assert.equal(shelf.wishlist.length,0);
assert.throws(()=>merge({version:2},two));
console.log('PASS concurrent revisions, rating clear, status, retry, schema');
