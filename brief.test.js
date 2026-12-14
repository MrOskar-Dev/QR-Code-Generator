import {test} from 'node:test'
import assert from 'node:assert/strict'
import {describe} from './brief.js'
import {themes, wrapCode} from './wraps.js'

test('local descriptions in Polish and English match the same layers',()=>{
  const pl=describe('Golden retriever w okularach na plaży, niebieski kod z łapką')
  assert.deepEqual(pl,describe('Dog in sunglasses on a beach, blue QR with a paw'))
  assert.deepEqual(pl.layers,['Puppy','Sunglasses','Beach','Paw pattern','blue QR'])
  assert.deepEqual(describe('Mikołaj i zielona choinka').layers,['Santa','Tree pattern','green QR'])
  assert.deepEqual(describe('???').layers,[])
})
test('every frame can be addressed using its display name',()=>{
  for(const group of Object.values(themes))
    for(const name of Object.keys(group)) assert.equal(describe(name).frame.name,name)
})
test('accessories stay local to one composition and leave QR placement unchanged',()=>{
  const draw=extras=>wrapCode('Puppy',4096,'<svg><path/></svg>',33,extras)
  const original=draw()
  const scene=draw(describe('dog in sunglasses at the beach'))
  assert.match(scene,/#97ddef/)
  assert.match(scene,/#a9e8ff/)
  assert.equal(scene.slice(scene.lastIndexOf('<svg')),original.slice(original.lastIndexOf('<svg')))
  assert.equal(draw(),original)
})
