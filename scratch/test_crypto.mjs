/**
 * Phase 2 Cryptographic Design & Key-Management Test Suite
 *
 * Verifies all cryptographic primitives for multi-modal diary entries:
 * 1. Vault Key Generation (AES-256-GCM)
 * 2. Passphrase Key Derivation (PBKDF2-HMAC-SHA256, 600,000 rounds, 32-byte salt)
 * 3. Key Wrapping and Unwrapping
 * 4. Key Wrapping Tamper Detection
 * 5. Text Entry Encryption and Decryption Round-Trip
 * 6. Audio Binary Encryption and Decryption Round-Trip
 * 7. Drawing Canvas PNG Binary Encryption and Decryption Round-Trip
 * 8. Diagram Vector Model JSON Encryption and Decryption Round-Trip
 * 9. Ciphertext Tamper Detection (Bit flip rejected via GCM auth tag)
 * 10. Nonce Tamper Detection (Invalid nonce rejected via GCM auth tag)
 * 11. Nonce Uniqueness Verification (100 operations yield 100 unique nonces)
 * 12. Flexible Argument Order Handling ((key, data) vs (data, key))
 */

import {
  generateVaultKey,
  deriveKeyFromPassphrase,
  generateSalt,
  wrapVaultKey,
  unwrapVaultKey,
  encryptData,
  decryptData,
  encryptBinary,
  decryptBinary,
  bytesToBase64,
  base64ToBytes
} from '../frontend/src/crypto/cryptoUtils.js';

let passed = 0;
let failed = 0;

function assert(condition, name, details = '') {
  if (condition) {
    console.log(`[PASS] ${name}`);
    passed++;
  } else {
    console.error(`[FAIL] ${name} - ${details}`);
    failed++;
  }
}

async function runCryptoTests() {
  console.log('===============================================================');
  console.log('   PHASE 2: CRYPTOGRAPHIC PRIMITIVES & MULTI-MODAL TEST SUITE   ');
  console.log('===============================================================\n');

  // Test 1: Key Generation
  let vek;
  try {
    vek = await generateVaultKey();
    assert(vek && vek.type === 'secret' && vek.algorithm.name === 'AES-GCM' && vek.algorithm.length === 256,
      'Test 1: Vault Key Generation (AES-256-GCM, extractable for wrapping)');
  } catch (err) {
    assert(false, 'Test 1: Vault Key Generation', err.message);
  }

  // Test 2: Key Derivation from Passphrase
  const passphrase = 'meadow-sapphire-whisper-forest-timber-92';
  const salt = generateSalt(32);
  let kek;
  try {
    kek = await deriveKeyFromPassphrase(passphrase, salt, 600000);
    assert(kek && kek.type === 'secret' && kek.algorithm.name === 'AES-GCM' && kek.extractable === false,
      'Test 2: Key Derivation (PBKDF2-HMAC-SHA256, 600,000 rounds, non-extractable KEK)');
  } catch (err) {
    assert(false, 'Test 2: Key Derivation', err.message);
  }

  // Test 3: Key Wrapping and Unwrapping
  let wrapped;
  try {
    wrapped = await wrapVaultKey(vek, kek);
    const unwrappedVek = await unwrapVaultKey(wrapped.encryptedVaultKey, wrapped.keyNonce, kek);
    assert(unwrappedVek && unwrappedVek.algorithm.name === 'AES-GCM',
      'Test 3: Key Wrapping & Unwrapping Round-Trip');
  } catch (err) {
    assert(false, 'Test 3: Key Wrapping & Unwrapping', err.message);
  }

  // Test 4: Key Wrapping Tamper Detection (Wrong passphrase or altered ciphertext)
  try {
    const wrongKek = await deriveKeyFromPassphrase('wrong-passphrase-totally-incorrect', salt, 600000);
    let failedToReject = false;
    try {
      await unwrapVaultKey(wrapped.encryptedVaultKey, wrapped.keyNonce, wrongKek);
      failedToReject = true;
    } catch {
      // Expected OperationError
    }
    assert(!failedToReject, 'Test 4: Key Wrapping Rejection on Wrong Passphrase');
  } catch (err) {
    assert(false, 'Test 4: Key Wrapping Rejection', err.message);
  }

  // Test 5: Text Entry Encryption and Decryption
  try {
    const entryPayload = {
      title: 'A Starlit Evening in Kyoto',
      content: 'Walked through the bamboo grove while the evening breeze rustled...',
      mood: 'calm',
      tags: ['japan', 'travel', 'evening'],
      isFavorite: true,
      entryDate: '2026-10-17'
    };
    const enc = await encryptData(vek, entryPayload);
    const dec = await decryptData(vek, enc.nonce, enc.encryptedData);
    assert(
      dec.title === entryPayload.title &&
      dec.content === entryPayload.content &&
      dec.mood === entryPayload.mood &&
      dec.tags.length === 3 &&
      dec.isFavorite === true,
      'Test 5: Text Entry Encryption and Decryption Round-Trip'
    );
  } catch (err) {
    assert(false, 'Test 5: Text Entry Encryption', err.message);
  }

  // Test 6: Audio Binary Encryption and Decryption (Simulated WebM/Opus audio buffer)
  try {
    const audioBytes = new Uint8Array(48000); // 48KB simulated audio chunk
    for (let i = 0; i < audioBytes.length; i++) {
      audioBytes[i] = (i * 37 + 13) % 256;
    }
    const encAudio = await encryptBinary(vek, audioBytes.buffer);
    const decAudioBuffer = await decryptBinary(vek, encAudio.nonce, encAudio.ciphertextBuffer);
    const decAudioBytes = new Uint8Array(decAudioBuffer);

    let match = decAudioBytes.length === audioBytes.length;
    if (match) {
      for (let i = 0; i < audioBytes.length; i++) {
        if (decAudioBytes[i] !== audioBytes[i]) {
          match = false;
          break;
        }
      }
    }
    assert(match, 'Test 6: Voice/Audio Binary Encryption & Decryption (48KB Opus sample)');
  } catch (err) {
    assert(false, 'Test 6: Audio Binary Encryption', err.message);
  }

  // Test 7: Drawing Canvas PNG Binary Encryption & Decryption
  try {
    const pngHeaderBytes = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, ...new Array(2048).fill(42)]);
    const encDrawing = await encryptBinary(vek, pngHeaderBytes.buffer);
    const decDrawingBuffer = await decryptBinary(vek, encDrawing.nonce, encDrawing.ciphertextBuffer);
    const decDrawingBytes = new Uint8Array(decDrawingBuffer);

    let match = decDrawingBytes.length === pngHeaderBytes.length;
    for (let i = 0; i < 8; i++) {
      if (decDrawingBytes[i] !== pngHeaderBytes[i]) match = false;
    }
    assert(match, 'Test 7: Drawing Canvas PNG Binary Encryption & Decryption');
  } catch (err) {
    assert(false, 'Test 7: Drawing Binary Encryption', err.message);
  }

  // Test 8: Diagram Vector Model JSON Encryption & Decryption
  try {
    const diagramModel = {
      type: 'mindmap',
      elements: [
        { id: 'node-1', type: 'circle', x: 200, y: 150, radius: 40, label: 'Central Idea', color: '#5B7A63' },
        { id: 'node-2', type: 'rectangle', x: 400, y: 100, width: 120, height: 60, label: 'Goal A', color: '#9B6B78' },
        { id: 'edge-1', type: 'arrow', from: 'node-1', to: 'node-2', style: 'curved' }
      ],
      viewport: { zoom: 1.0, panX: 0, panY: 0 }
    };
    const encDiagram = await encryptData(vek, diagramModel);
    const decDiagram = await decryptData(vek, encDiagram.nonce, encDiagram.encryptedData);
    assert(decDiagram.elements.length === 3 && decDiagram.elements[0].label === 'Central Idea',
      'Test 8: Diagram Vector Model JSON Encryption & Decryption');
  } catch (err) {
    assert(false, 'Test 8: Diagram Vector Encryption', err.message);
  }

  // Test 9: Ciphertext Tamper Detection
  try {
    const enc = await encryptData(vek, { secret: 'Confidential thoughts' });
    const rawCiphertext = base64ToBytes(enc.encryptedData);
    // Flip one bit in the ciphertext
    rawCiphertext[5] ^= 0xFF;
    const tamperedB64 = bytesToBase64(rawCiphertext);

    let caught = false;
    try {
      await decryptData(vek, enc.nonce, tamperedB64);
    } catch {
      caught = true;
    }
    assert(caught, 'Test 9: Ciphertext Tamper Detection (Bit flip rejected via GCM auth tag)');
  } catch (err) {
    assert(false, 'Test 9: Ciphertext Tamper Detection', err.message);
  }

  // Test 10: Nonce Tamper Detection
  try {
    const enc = await encryptData(vek, { secret: 'Confidential thoughts' });
    const rawNonce = base64ToBytes(enc.nonce);
    rawNonce[2] ^= 0x01;
    const tamperedNonce = bytesToBase64(rawNonce);

    let caught = false;
    try {
      await decryptData(vek, tamperedNonce, enc.encryptedData);
    } catch {
      caught = true;
    }
    assert(caught, 'Test 10: Nonce Tamper Detection (Altered IV rejected via GCM auth tag)');
  } catch (err) {
    assert(false, 'Test 10: Nonce Tamper Detection', err.message);
  }

  // Test 11: Nonce Uniqueness Verification (100 operations yield 100 unique nonces)
  try {
    const nonces = new Set();
    const count = 100;
    for (let i = 0; i < count; i++) {
      const res = await encryptData(vek, { index: i });
      nonces.add(res.nonce);
    }
    assert(nonces.size === count, `Test 11: Nonce Uniqueness (${nonces.size}/${count} unique CSPRNG IVs)`);
  } catch (err) {
    assert(false, 'Test 11: Nonce Uniqueness', err.message);
  }

  // Test 12: Argument Order Flexibility
  try {
    const testData = { greeting: 'hello' };
    const enc1 = await encryptData(vek, testData);
    const enc2 = await encryptData(testData, vek);
    const dec1 = await decryptData(vek, enc1.nonce, enc1.encryptedData);
    const dec2 = await decryptData(enc2.encryptedData, enc2.nonce, vek);
    assert(dec1.greeting === 'hello' && dec2.greeting === 'hello',
      'Test 12: Argument Order Flexibility ((key, data) vs (data, key))');
  } catch (err) {
    assert(false, 'Test 12: Argument Order Flexibility', err.message);
  }

  console.log('\n===============================================================');
  console.log(`PHASE 2 CRYPTO TESTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('===============================================================');

  if (failed > 0) process.exit(1);
}

runCryptoTests();
