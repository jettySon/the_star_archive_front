import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {transformSync} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const source=readFileSync(new URL('../src/daily-reading-lead.tsx',import.meta.url),'utf8');
const {code}=transformSync(source,{loader:'tsx',jsx:'automatic',format:'cjs'});
const compiled={exports:{}};
new Function('module','exports','require',code)(compiled,compiled.exports,createRequire(import.meta.url));
const render=saved=>renderToStaticMarkup(createElement(compiled.exports.DailyReadingLead,{report:{
  finalDailyParagraphs:saved,summary:{text:'요약'},synthesis:{text:'종합'}
}}));
test('today displays the finalized paragraphs in order as plain text',()=>{
  assert.equal(render(['첫 문단','<br>']),'<p>첫 문단</p><p>&lt;br&gt;</p>');
});
test('older and malformed receipts retain both original passages',()=>{
  for(const value of [undefined,[],['첫 문단','  '],{},'문자열'])assert.equal(render(value),'<p>요약</p><p>종합</p>');
});
