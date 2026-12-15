import assert from 'node:assert/strict'
import { test } from 'node:test'
import { b64, SignData } from '../src/services/CryptoService.ts'

test('decodes Base64URL with or without padding', () => {
  for (const length of [0, 1, 2, 3, 32, 128]) {
    const bytes = Uint8Array.from({ length }, (_, i) => 255 - i)
    const encoded = Buffer.from(bytes).toString('base64url')
    const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=')
    assert.equal(b64.encode(bytes), encoded)
    assert.deepEqual(b64.decode(encoded), bytes)
    assert.deepEqual(b64.decode(padded), bytes)
  }
})

test('native decoder still rejects malformed Base64URL', {
  skip: typeof Uint8Array.fromBase64 !== 'function',
}, () => {
  for (const input of ['A', 'Zg=', 'Zg===', '+g', 'Zh']) {
    assert.throws(() => b64.decode(input), SyntaxError, input)
  }
  assert.deepEqual(b64.decode(' Zm9v '), Uint8Array.of(102, 111, 111))
})

test('imports a 171-character setup key and verifies its unpadded HMAC', async () => {
  const setup = Buffer.alloc(128, 42).toString('base64url')
  assert.equal(setup.length, 171)
  const signer = new SignData(await SignData.importKey(setup))
  const signature = await signer.encode('message')
  assert.equal(signature.length, 43)
  assert.equal(await signer.decode('message', signature), true)
  assert.equal(await signer.decode('different message', signature), false)
})
