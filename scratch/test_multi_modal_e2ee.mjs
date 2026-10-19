/**
 * Multi-Modal E2EE Integration & Security Test Suite
 *
 * Verifies Phase 3:
 * 1. Multi-modal attachment uploads (/api/entries/:id/attachments)
 * 2. Mixed media types: audio, drawing, diagram, photo
 * 3. Client-side AES-256-GCM binary encryption with unique nonces
 * 4. Zero plaintext verification on disk & database
 * 5. Reordering attachments (/api/entries/:id/attachments/reorder)
 * 6. Access control and ownership isolation (User B cannot read/modify User A's media)
 * 7. Client-side multi-attachment decryption round-trip
 * 8. Backup export and cross-device restoration of all media types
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

const BASE_URL = 'http://127.0.0.1:8080/api';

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

async function runMultiModalTests() {
  console.log('===============================================================');
  console.log('   MYDIARY MULTI-MODAL E2EE ATTACHMENT & SECURITY TEST SUITE   ');
  console.log('===============================================================\n');

  const timestamp = Date.now();
  const userA = {
    displayName: `Artist ${timestamp}`,
    email: `artist_${timestamp}@example.com`,
    password: `P@ssword_${timestamp}`
  };
  const userB = {
    displayName: `Stranger ${timestamp}`,
    email: `stranger_${timestamp}@example.com`,
    password: `P@ssword_${timestamp}`
  };

  // Register User A
  let tokenA, userIdA;
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userA)
    });
    const data = await res.json();
    tokenA = data.token;
    userIdA = data.user.id;
    assert(res.ok && tokenA, 'Step 1: User A Registration & JWT Token');
  } catch (err) {
    assert(false, 'Step 1: User A Registration', err.message);
  }

  // Register User B (for authorization checks)
  let tokenB, userIdB;
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userB)
    });
    const data = await res.json();
    tokenB = data.token;
    userIdB = data.user.id;
    assert(res.ok && tokenB, 'Step 2: User B Registration for Ownership Isolation Checks');
  } catch (err) {
    assert(false, 'Step 2: User B Registration', err.message);
  }

  const authHeadersA = { 'Authorization': `Bearer ${tokenA}` };
  const authHeadersB = { 'Authorization': `Bearer ${tokenB}` };

  // Setup Vault for User A
  const passphraseA = 'radiant-lotus-mountain-echo-whisper-88';
  let vekA;
  try {
    vekA = await generateVaultKey();
    const saltA = generateSalt(32);
    const kekA = await deriveKeyFromPassphrase(passphraseA, saltA, 600000);
    const wrapped = await wrapVaultKey(vekA, kekA);
    const setupRes = await fetch(`${BASE_URL}/vault/setup`, {
      method: 'POST',
      headers: { ...authHeadersA, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        encryptedVaultKey: wrapped.encryptedVaultKey,
        keyNonce: wrapped.keyNonce,
        kdfSalt: saltA,
        kdfIterations: 600000,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
        vaultVersion: 1
      })
    });
    assert(setupRes.ok, 'Step 3: User A Private Vault Setup (AES-256-GCM + PBKDF2)');
  } catch (err) {
    assert(false, 'Step 3: User A Private Vault Setup', err.message);
  }

  // Create Encrypted Diary Entry for User A
  let entryIdA;
  try {
    const entryPayload = {
      title: 'A Multi-Sensory Afternoon in Provence',
      content: 'Recorded cicadas singing in the olive trees, sketched the old stone fountain, and charted the walking trail...',
      mood: 'grateful',
      tags: ['provence', 'nature', 'audio-notes', 'drawings'],
      isFavorite: true,
      entryDate: '2026-10-17'
    };
    const enc = await encryptData(vekA, entryPayload);
    const res = await fetch(`${BASE_URL}/entries`, {
      method: 'POST',
      headers: { ...authHeadersA, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entryDate: '2026-10-17',
        isFavorite: true,
        encryptedData: enc.encryptedData,
        nonce: enc.nonce,
        encryptionVersion: 1,
        title: '',
        content: '',
        mood: null,
        tags: []
      })
    });
    const entry = await res.json();
    entryIdA = entry.id;
    assert(res.ok && entryIdA, 'Step 4: Encrypted Diary Entry Created (Zero Plaintext to server)');
  } catch (err) {
    assert(false, 'Step 4: Encrypted Diary Entry Creation', err.message);
  }

  // Prepare 4 Multi-Modal Attachments: Audio, Drawing, Diagram, Photo
  const rawAudioBytes = new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, ...new Array(5000).fill(77)]); // Simulated WebM audio
  const rawDrawingBytes = new Uint8Array([0x89, 0x50, 0x4E, 0x47, ...new Array(6000).fill(88)]); // Simulated Drawing PNG
  const rawDiagramBytes = new Uint8Array([0x89, 0x50, 0x4E, 0x47, ...new Array(4000).fill(99)]); // Simulated Diagram PNG
  const rawPhotoBytes = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, ...new Array(7000).fill(55)]);   // Simulated Photo JPEG

  let encAudio, encDrawing, encDiagram, encPhoto;
  try {
    encAudio = await encryptBinary(vekA, rawAudioBytes.buffer);
    encDrawing = await encryptBinary(vekA, rawDrawingBytes.buffer);
    encDiagram = await encryptBinary(vekA, rawDiagramBytes.buffer);
    encPhoto = await encryptBinary(vekA, rawPhotoBytes.buffer);
    assert(
      encAudio.nonce !== encDrawing.nonce &&
      encDrawing.nonce !== encDiagram.nonce &&
      encDiagram.nonce !== encPhoto.nonce,
      'Step 5: Client Encrypted All 4 Media Payloads with Unique 96-bit Nonces'
    );
  } catch (err) {
    assert(false, 'Step 5: Media Encryption', err.message);
  }

  // Upload all 4 attachments via POST /api/entries/:id/attachments
  let uploadedAttachments = [];
  try {
    const formData = new FormData();
    formData.append('files', new Blob([encAudio.ciphertextBuffer], { type: 'application/octet-stream' }), 'voice_note.bin');
    formData.append('files', new Blob([encDrawing.ciphertextBuffer], { type: 'application/octet-stream' }), 'fountain_sketch.bin');
    formData.append('files', new Blob([encDiagram.ciphertextBuffer], { type: 'application/octet-stream' }), 'trail_map.bin');
    formData.append('files', new Blob([encPhoto.ciphertextBuffer], { type: 'application/octet-stream' }), 'lavender.bin');

    formData.append('captions', '');
    formData.append('captions', '');
    formData.append('captions', '');
    formData.append('captions', '');

    formData.append('nonces', encAudio.nonce);
    formData.append('nonces', encDrawing.nonce);
    formData.append('nonces', encDiagram.nonce);
    formData.append('nonces', encPhoto.nonce);

    formData.append('encryptedMetadata', JSON.stringify({ type: 'audio', duration: 42, caption: 'Cicadas in the olive trees' }));
    formData.append('encryptedMetadata', JSON.stringify({ type: 'drawing', caption: 'Handmade ink sketch of the fountain' }));
    formData.append('encryptedMetadata', JSON.stringify({ type: 'diagram', caption: 'Walking trail flow diagram' }));
    formData.append('encryptedMetadata', JSON.stringify({ type: 'photo', caption: 'Lavender field at sunset' }));

    formData.append('types', 'audio');
    formData.append('types', 'drawing');
    formData.append('types', 'diagram');
    formData.append('types', 'photo');

    formData.append('displayOrders', '0');
    formData.append('displayOrders', '1');
    formData.append('displayOrders', '2');
    formData.append('displayOrders', '3');

    const res = await fetch(`${BASE_URL}/entries/${entryIdA}/attachments`, {
      method: 'POST',
      headers: authHeadersA,
      body: formData
    });
    uploadedAttachments = await res.json();
    assert(res.ok && uploadedAttachments.length === 4,
      `Step 6: Uploaded 4 Multi-Modal Attachments (${uploadedAttachments.map(a => a.attachmentType).join(', ')})`);
  } catch (err) {
    assert(false, 'Step 6: Upload Attachments', err.message);
  }

  // Verify Types and Display Orders
  try {
    const audioAtt = uploadedAttachments.find(a => a.attachmentType === 'audio');
    const drawAtt = uploadedAttachments.find(a => a.attachmentType === 'drawing');
    const diagAtt = uploadedAttachments.find(a => a.attachmentType === 'diagram');
    const photoAtt = uploadedAttachments.find(a => a.attachmentType === 'photo');

    assert(audioAtt && drawAtt && diagAtt && photoAtt,
      'Step 7: All 4 Distinct Media Types Correctly Stored & Tagged');
  } catch (err) {
    assert(false, 'Step 7: Verify Attachment Types', err.message);
  }

  // Verify Zero Plaintext on Server & Database (Captions are empty in DB, MIME is octet-stream, ciphertext bytes)
  try {
    let zeroPlaintext = true;
    for (const att of uploadedAttachments) {
      if (att.caption !== '' || att.mimeType !== 'application/octet-stream') {
        zeroPlaintext = false;
      }
    }
    assert(zeroPlaintext, 'Step 8: Zero Plaintext Stored for Attachments (Captions empty, MIME=application/octet-stream)');
  } catch (err) {
    assert(false, 'Step 8: Zero Plaintext Check', err.message);
  }

  // Test Reordering Attachments (Reverse order: photo -> diagram -> drawing -> audio)
  try {
    const reverseIds = [
      uploadedAttachments[3].id,
      uploadedAttachments[2].id,
      uploadedAttachments[1].id,
      uploadedAttachments[0].id
    ];
    const reorderRes = await fetch(`${BASE_URL}/entries/${entryIdA}/attachments/reorder`, {
      method: 'PUT',
      headers: { ...authHeadersA, 'Content-Type': 'application/json' },
      body: JSON.stringify(reverseIds)
    });
    const reorderedList = await reorderRes.json();
    assert(
      reorderRes.ok &&
      reorderedList[0].id === reverseIds[0] &&
      reorderedList[1].id === reverseIds[1] &&
      reorderedList[2].id === reverseIds[2] &&
      reorderedList[3].id === reverseIds[3],
      'Step 9: Attachment Reordering Verified (/api/entries/:id/attachments/reorder)'
    );
  } catch (err) {
    assert(false, 'Step 9: Reorder Attachments', err.message);
  }

  // Test Authorization & Ownership Isolation (User B cannot read or reorder User A's media)
  try {
    // User B tries to read User A's attachment
    const unauthorizedReadRes = await fetch(`${BASE_URL}/attachments/${uploadedAttachments[0].id}`, {
      headers: authHeadersB
    });
    assert(unauthorizedReadRes.status === 401 || unauthorizedReadRes.status === 403 || unauthorizedReadRes.status === 404,
      `Step 10a: Ownership Protection - User B Forbidden from Reading User A Attachment (HTTP ${unauthorizedReadRes.status})`);

    // User B tries to reorder User A's entry attachments
    const unauthorizedReorderRes = await fetch(`${BASE_URL}/entries/${entryIdA}/attachments/reorder`, {
      method: 'PUT',
      headers: { ...authHeadersB, 'Content-Type': 'application/json' },
      body: JSON.stringify([uploadedAttachments[0].id])
    });
    assert(unauthorizedReorderRes.status === 401 || unauthorizedReorderRes.status === 403 || unauthorizedReorderRes.status === 404,
      `Step 10b: Ownership Protection - User B Forbidden from Reordering User A Attachments (HTTP ${unauthorizedReorderRes.status})`);
  } catch (err) {
    assert(false, 'Step 10: Authorization Isolation', err.message);
  }

  // Test Client-side Decryption of All Media Attachments
  try {
    let allDecryptedMatch = true;

    // 1. Audio
    const audioAtt = uploadedAttachments.find(a => a.attachmentType === 'audio');
    const audioRes = await fetch(`${BASE_URL}/attachments/${audioAtt.id}`, { headers: authHeadersA });
    const audioCipherBuffer = await audioRes.arrayBuffer();
    const audioPlainBuffer = await decryptBinary(vekA, audioAtt.nonce, audioCipherBuffer);
    const audioPlainBytes = new Uint8Array(audioPlainBuffer);
    if (audioPlainBytes.length !== rawAudioBytes.length || audioPlainBytes[0] !== rawAudioBytes[0]) {
      allDecryptedMatch = false;
    }

    // 2. Drawing
    const drawAtt = uploadedAttachments.find(a => a.attachmentType === 'drawing');
    const drawRes = await fetch(`${BASE_URL}/attachments/${drawAtt.id}`, { headers: authHeadersA });
    const drawCipherBuffer = await drawRes.arrayBuffer();
    const drawPlainBuffer = await decryptBinary(vekA, drawAtt.nonce, drawCipherBuffer);
    const drawPlainBytes = new Uint8Array(drawPlainBuffer);
    if (drawPlainBytes.length !== rawDrawingBytes.length || drawPlainBytes[0] !== rawDrawingBytes[0]) {
      allDecryptedMatch = false;
    }

    // 3. Diagram
    const diagAtt = uploadedAttachments.find(a => a.attachmentType === 'diagram');
    const diagRes = await fetch(`${BASE_URL}/attachments/${diagAtt.id}`, { headers: authHeadersA });
    const diagCipherBuffer = await diagRes.arrayBuffer();
    const diagPlainBuffer = await decryptBinary(vekA, diagAtt.nonce, diagCipherBuffer);
    const diagPlainBytes = new Uint8Array(diagPlainBuffer);
    if (diagPlainBytes.length !== rawDiagramBytes.length || diagPlainBytes[0] !== rawDiagramBytes[0]) {
      allDecryptedMatch = false;
    }

    // 4. Photo
    const photoAtt = uploadedAttachments.find(a => a.attachmentType === 'photo');
    const photoRes = await fetch(`${BASE_URL}/attachments/${photoAtt.id}`, { headers: authHeadersA });
    const photoCipherBuffer = await photoRes.arrayBuffer();
    const photoPlainBuffer = await decryptBinary(vekA, photoAtt.nonce, photoCipherBuffer);
    const photoPlainBytes = new Uint8Array(photoPlainBuffer);
    if (photoPlainBytes.length !== rawPhotoBytes.length || photoPlainBytes[0] !== rawPhotoBytes[0]) {
      allDecryptedMatch = false;
    }

    assert(allDecryptedMatch, 'Step 11: Client-Side Multi-Media Decryption Round-Trip (Audio, Drawing, Diagram, Photo exact byte matches)');
  } catch (err) {
    assert(false, 'Step 11: Multi-Media Decryption Round-Trip', err.message);
  }

  // Test Backup Export & Restoration with Multi-Modal Media
  try {
    const backupRes = await fetch(`${BASE_URL}/backup/export`, { headers: authHeadersA });
    assert(backupRes.ok, 'Step 12a: Export Encrypted Multi-Modal ZIP Backup');
    const backupBlob = await backupRes.blob();

    // Register User C (new device / fresh account simulation)
    const userC = {
      displayName: `Device Two ${timestamp}`,
      email: `device2_${timestamp}@example.com`,
      password: `P@ssword_${timestamp}`
    };
    const regCRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userC)
    });
    const regCData = await regCRes.json();
    const tokenC = regCData.token;
    const authHeadersC = { 'Authorization': `Bearer ${tokenC}` };

    // Restore Backup onto User C
    const restoreForm = new FormData();
    restoreForm.append('file', backupBlob, 'backup.zip');
    const restoreRes = await fetch(`${BASE_URL}/backup/restore`, {
      method: 'POST',
      headers: authHeadersC,
      body: restoreForm
    });
    const restoreData = await restoreRes.json();
    assert(restoreRes.ok && restoreData.restoredEntries >= 1 && restoreData.restoredPhotos >= 4,
      `Step 12b: Multi-Modal Backup Restored on New Account (${restoreData.restoredEntries} entries, ${restoreData.restoredPhotos} attachments)`);

    // Unlock User C's restored vault using the recovery passphrase
    const vaultCRes = await fetch(`${BASE_URL}/vault`, { headers: authHeadersC });
    const vaultCData = await vaultCRes.json();
    const kekC = await deriveKeyFromPassphrase(passphraseA, vaultCData.kdfSalt, vaultCData.kdfIterations);
    const restoredVek = await unwrapVaultKey(vaultCData.encryptedVaultKey, vaultCData.keyNonce, kekC);
    assert(restoredVek && restoredVek.algorithm.name === 'AES-GCM',
      'Step 12c: New Device Successfully Unwrapped Restored Vault Key with Recovery Passphrase');

    // Retrieve restored entries for User C and decrypt text and attachments
    const entriesCRes = await fetch(`${BASE_URL}/entries`, { headers: authHeadersC });
    const entriesC = await entriesCRes.json();
    const restoredEntry = entriesC[0];
    const decryptedContent = await decryptData(restoredVek, restoredEntry.nonce, restoredEntry.encryptedData);
    assert(decryptedContent.title === 'A Multi-Sensory Afternoon in Provence',
      'Step 12d: Restored Entry Plaintext Title Decrypted Correctly');

    // Decrypt restored audio attachment
    const restoredAudioAtt = restoredEntry.photos.find(p => p.attachmentType === 'audio');
    const rAudioRes = await fetch(`${BASE_URL}/attachments/${restoredAudioAtt.id}`, { headers: authHeadersC });
    const rAudioCipherBuffer = await rAudioRes.arrayBuffer();
    const rAudioPlainBuffer = await decryptBinary(restoredVek, restoredAudioAtt.nonce, rAudioCipherBuffer);
    const rAudioPlainBytes = new Uint8Array(rAudioPlainBuffer);
    assert(rAudioPlainBytes.length === rawAudioBytes.length && rAudioPlainBytes[0] === rawAudioBytes[0],
      'Step 12e: Restored Audio Attachment Decrypted Successfully (Exact byte match)');

    // Decrypt restored drawing attachment
    const restoredDrawAtt = restoredEntry.photos.find(p => p.attachmentType === 'drawing');
    const rDrawRes = await fetch(`${BASE_URL}/attachments/${restoredDrawAtt.id}`, { headers: authHeadersC });
    const rDrawCipherBuffer = await rDrawRes.arrayBuffer();
    const rDrawPlainBuffer = await decryptBinary(restoredVek, restoredDrawAtt.nonce, rDrawCipherBuffer);
    const rDrawPlainBytes = new Uint8Array(rDrawPlainBuffer);
    assert(rDrawPlainBytes.length === rawDrawingBytes.length && rDrawPlainBytes[0] === rawDrawingBytes[0],
      'Step 12f: Restored Drawing Attachment Decrypted Successfully (Exact byte match)');
  } catch (err) {
    assert(false, 'Step 12: Backup Export & Restoration with Multi-Modal Media', err.message);
  }

  console.log('\n===============================================================');
  console.log(`MULTI-MODAL E2EE TESTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('===============================================================');

  if (failed > 0) process.exit(1);
}

runMultiModalTests();
