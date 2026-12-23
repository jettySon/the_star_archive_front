import test from 'node:test';
import assert from 'node:assert/strict';
import {shuffleDeck,shuffleRemaining,dealtDirections} from '../src/press/draw-deck.mjs';
import symbols from '../assets/card-symbols.json' with {type:'json'};
import {drawNotes} from '../src/press/draw-notes.mjs';

test('directions are independent per card with a 30% reversal chance and no quota',()=>{
  const draws=[.8,.4,.299999,.3,0];
  const deck=shuffleDeck(3,()=>draws.shift());
  assert.deepEqual(deck.reversed,[true,false,true]);
  for(const r of [.99,.01]){
    const {order,reversed}=shuffleDeck(78,()=>r);
    assert.equal(new Set(order).size,78);
    assert.ok(reversed.every(value=>value===(r<.3)));
  }
});

test('reshuffling the remaining cards preserves held directions, even with gaps',()=>{
  const deck=shuffleDeck(78,()=>.75);
  const held=[42,null,0,null,55,18,null];
  const next=shuffleRemaining(deck,held,()=>.1);
  assert.deepEqual(dealtDirections([42,5,0,1,55,18,77],next),[false,true,false,true,false,false,true]);
  assert.equal(deck.reversed[5],false);
});

test('saved directions follow role order and old readings stay upright',()=>{
  const deck=shuffleDeck(78,()=>.1);
  const picks=[77,2,30],record={picks,reversed:[true,false,true]};
  assert.deepEqual(dealtDirections(picks,deck,record),record.reversed);
  assert.deepEqual(dealtDirections(picks,deck,{picks}),[false,false,false]);
});

test('the reveal only carries the title, sky motif and actual card symbols',()=>{
  assert.equal(Object.keys(drawNotes).length,78);
  for(const [id,note] of Object.entries(drawNotes)){
    assert.deepEqual(Object.keys(note).sort(),['motif','title']);
    assert.ok(symbols[id].length>0);
  }
});
