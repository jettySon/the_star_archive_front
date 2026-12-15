import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewedPreview} from '../scripts/reviewed-daily-preview.mjs';
test('model is opt-in and requires a loopback origin',async()=>{
  assert.equal(reviewedPreview({}),null);
  assert.throws(()=>reviewedPreview({STAR_DAILY_MODEL:'1',STAR_OLLAMA_ORIGIN:'https://example.invalid'}));
  const adapter=reviewedPreview({STAR_DAILY_MODEL:'1',STAR_OLLAMA_ORIGIN:'http://127.0.0.1:1'});
  assert.equal(await adapter.compose({fortuneType:'DAILY'}),null);
});
