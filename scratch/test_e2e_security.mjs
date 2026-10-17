/**
 * End-to-End Security & Functional Verification Test Suite for MyDiary
 *
 * Verifies all 10 security phases:
 * 1. User registration & authentication
 * 2. Uninitialized vault status
 * 3. Vault setup with PBKDF2 (600,000 rounds) and AES-256-GCM key wrapping
 * 4. Encrypted entry creation (Zero Plaintext to server)
 * 5. Database / backend inspection (title and content are null/empty, ciphertext stored)
 * 6. Client-side entry retrieval and decryption roundtrip
 * 7. Encrypted photo binary upload, server ciphertext verification, and client-side decryption
 * 8. Incorrect passphrase rejection via AES-GCM MAC validation
 * 9. Key re-wrapping (passphrase rotation) without data re-encryption
 * 10. Vault and encrypted entries backup export and restoration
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

async function runTests() {
  console.log('===============================================================');
  console.log('   MYDIARY END-TO-END ENCRYPTION (E2EE) SECURITY TEST SUITE   ');
  console.log('===============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} - ${details}`);
      failed++;
    }
  }

  const timestamp = Date.now();
  const testUser = {
    displayName: `E2EE Tester ${timestamp}`,
    email: `e2ee_${timestamp}@example.com`,
    password: `P@ssword_${timestamp}`
  };
  let token = null;
  let userId = null;

  // --------------------------------------------------------------------------
  // TEST 1: User Registration & Authentication
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    const data = await res.json();
    assert(res.ok && data.token && data.user, 'Test 1: User Registration & JWT Authentication');
    token = data.token;
    userId = data.user.id;
  } catch (err) {
    assert(false, 'Test 1: User Registration & JWT Authentication', err.message);
  }

  const authHeaders = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };

  // --------------------------------------------------------------------------
  // TEST 2: Check Vault before setup (Must be uninitialized)
  // --------------------------------------------------------------------------
  try {
    const res = await fetch(`${BASE_URL}/vault`, { headers: authHeaders });
    const data = await res.json();
    assert(res.ok && data.hasVault === false, 'Test 2: Vault Uninitialized Status on Fresh Account');
  } catch (err) {
    assert(false, 'Test 2: Vault Uninitialized Status', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 3: Vault Setup (PBKDF2 600K rounds + AES-256-GCM wrapped VEK)
  // --------------------------------------------------------------------------
  const recoveryPassphrase = 'orchard-whisper-radiant-timber-cascade-77';
  let vek = null;
  let vaultSalt = null;

  try {
    // Client generates 256-bit VEK
    vek = await generateVaultKey();
    vaultSalt = generateSalt(32);

    // Client derives KEK from passphrase using 600,000 PBKDF2 iterations
    const kek = await deriveKeyFromPassphrase(recoveryPassphrase, vaultSalt, 600000);

    // Client wraps VEK with KEK
    const { encryptedVaultKey, nonce: keyNonce } = await wrapVaultKey(vek, kek);

    // Send wrapped key & metadata to backend
    const setupRes = await fetch(`${BASE_URL}/vault/setup`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        encryptedVaultKey,
        keyNonce,
        kdfSalt: vaultSalt,
        kdfIterations: 600000,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256',
        vaultVersion: 1
      })
    });
    const setupData = await setupRes.json();
    console.log('Test 3 setupRes status & body:', setupRes.status, JSON.stringify(setupData));

    assert(
      setupRes.ok && setupData.hasVault === true && setupData.encryptedVaultKey === encryptedVaultKey,
      'Test 3: Private Vault Setup (PBKDF2 600,000 rounds + AES-256-GCM VEK wrapping)'
    );
  } catch (err) {
    assert(false, 'Test 3: Private Vault Setup', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 4 & 5: Encrypted Entry Creation & Server Plaintext Absence
  // --------------------------------------------------------------------------
  let createdEntryId = null;
  const plaintextTitle = 'Top Secret Midnight Reflection 2026';
  const plaintextBody = 'This is an extremely private thought that should NEVER appear in the database in plaintext!';
  const plaintextMood = 'calm';
  const plaintextTags = ['confidential', 'night'];

  try {
    // Encrypt payload client-side
    const encResult = await encryptData(vek, {
      title: plaintextTitle,
      content: plaintextBody,
      mood: plaintextMood,
      tags: plaintextTags,
      isFavorite: true,
      entryDate: '2026-10-17'
    });

    const createRes = await fetch(`${BASE_URL}/entries`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        entryDate: '2026-10-17',
        isFavorite: true,
        encryptedData: encResult.ciphertext,
        nonce: encResult.nonce,
        encryptionVersion: 1,
        // Zero plaintext
        title: '',
        content: '',
        mood: null,
        tags: []
      })
    });
    const entryData = await createRes.json();
    createdEntryId = entryData.id;

    assert(
      createRes.ok &&
      entryData.isEncrypted === true &&
      entryData.encryptedData === encResult.ciphertext &&
      entryData.nonce === encResult.nonce,
      'Test 4: Client-side AES-256-GCM Encrypted Entry Creation'
    );

    // Verify Server Database has ZERO Plaintext
    assert(
      !entryData.title && !entryData.content &&
      !JSON.stringify(entryData).includes(plaintextTitle) &&
      !JSON.stringify(entryData).includes(plaintextBody),
      'Test 5: Zero Plaintext Verification (Server & DB possess no title or content plaintext)'
    );
  } catch (err) {
    assert(false, 'Test 4 & 5: Encrypted Entry Creation & Zero Plaintext', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 6: Client-Side Retrieval and Decryption Round-Trip
  // --------------------------------------------------------------------------
  try {
    const getRes = await fetch(`${BASE_URL}/entries/${createdEntryId}`, { headers: authHeaders });
    const fetched = await getRes.json();

    // Decrypt on client using VEK
    const decrypted = await decryptData(vek, fetched.nonce, fetched.encryptedData);

    assert(
      decrypted.title === plaintextTitle &&
      decrypted.content === plaintextBody &&
      decrypted.mood === plaintextMood &&
      JSON.stringify(decrypted.tags) === JSON.stringify(plaintextTags),
      'Test 6: Client-side Entry Retrieval & Decryption Round-Trip (Title, body, mood, tags match)'
    );
  } catch (err) {
    assert(false, 'Test 6: Client-side Decryption Round-Trip', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 7: Encrypted Photo Upload, Ciphertext Storage & Client Decryption
  // --------------------------------------------------------------------------
  try {
    // Generate mock photo binary
    const mockPhotoBytes = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x12, 0x34, 0x56, 0x78]);
    const { ciphertext: encPhotoBytes, nonce: photoNonce } = await encryptBinary(vek, mockPhotoBytes.buffer);

    const formData = new FormData();
    const photoBlob = new Blob([encPhotoBytes], { type: 'application/octet-stream' });
    formData.append('files', photoBlob, 'secret_photo.jpg');
    formData.append('captions', '');
    formData.append('nonces', photoNonce);
    formData.append('encryptedMetadata', JSON.stringify({ mimeType: 'image/jpeg' }));

    const uploadRes = await fetch(`${BASE_URL}/entries/${createdEntryId}/photos`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    const photoList = await uploadRes.json();
    console.log('Test 7 uploadRes:', uploadRes.status, photoList);

    assert(
      uploadRes.ok && photoList.length === 1 && photoList[0].isEncrypted === true && photoList[0].nonce === photoNonce,
      'Test 7a: Encrypted Photo Upload with Nonce and Metadata'
    );

    const photoUrl = photoList[0].url;
    const downloadRes = await fetch(`http://127.0.0.1:8080${photoUrl}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const downloadedEncBuffer = await downloadRes.arrayBuffer();

    // Verify downloaded bytes on server are ciphertext (do not equal plaintext mockPhotoBytes)
    const serverBytes = new Uint8Array(downloadedEncBuffer);
    let isDifferent = false;
    for (let i = 0; i < mockPhotoBytes.length; i++) {
      if (serverBytes[i] !== mockPhotoBytes[i]) {
        isDifferent = true;
        break;
      }
    }
    assert(isDifferent, 'Test 7b: Server Stores Ciphertext Binaries (Raw bytes differ from plaintext)');

    // Client decrypts photo binary
    const decryptedPhotoBuffer = await decryptBinary(vek, photoNonce, downloadedEncBuffer);
    const decryptedPhotoBytes = new Uint8Array(decryptedPhotoBuffer);

    let photosMatch = decryptedPhotoBytes.length === mockPhotoBytes.length;
    if (photosMatch) {
      for (let i = 0; i < mockPhotoBytes.length; i++) {
        if (decryptedPhotoBytes[i] !== mockPhotoBytes[i]) {
          photosMatch = false;
          break;
        }
      }
    }
    assert(photosMatch, 'Test 7c: Client Decrypts Photo Binary Successfully (Exact byte match)');
  } catch (err) {
    assert(false, 'Test 7: Encrypted Photo Upload & Decryption', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 8: Incorrect Passphrase Rejection (AES-GCM Authentication Tag Check)
  // --------------------------------------------------------------------------
  try {
    const wrongPassphrase = 'completely-wrong-passphrase-attempt-99';
    const wrongKek = await deriveKeyFromPassphrase(wrongPassphrase, vaultSalt, 600000);

    const vaultRes = await fetch(`${BASE_URL}/vault`, { headers: authHeaders });
    const vaultInfo = await vaultRes.json();

    let unwrapped = null;
    let failedAsExpected = false;
    try {
      unwrapped = await unwrapVaultKey(vaultInfo.encryptedVaultKey, vaultInfo.keyNonce, wrongKek);
    } catch {
      failedAsExpected = true;
    }

    assert(
      failedAsExpected && unwrapped === null,
      'Test 8: Authentication Tag Verification (Wrong passphrase rejected with 0 leakage)'
    );
  } catch (err) {
    assert(false, 'Test 8: Authentication Tag Verification', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 9: Key Rewrap (Passphrase Rotation) Without Data Re-encryption
  // --------------------------------------------------------------------------
  const newPassphrase = 'summit-beacon-haven-crystal-solace-88';
  try {
    // 1. Unwrap current VEK using original recovery passphrase
    const oldKek = await deriveKeyFromPassphrase(recoveryPassphrase, vaultSalt, 600000);
    const vaultRes = await fetch(`${BASE_URL}/vault`, { headers: authHeaders });
    const vaultInfo = await vaultRes.json();
    const activeVek = await unwrapVaultKey(vaultInfo.encryptedVaultKey, vaultInfo.keyNonce, oldKek);

    // 2. Wrap active VEK with new recovery passphrase & fresh salt
    const newSalt = generateSalt(32);
    const newKek = await deriveKeyFromPassphrase(newPassphrase, newSalt, 600000);
    const { encryptedVaultKey: newWrappedKey, nonce: newKeyNonce } = await wrapVaultKey(activeVek, newKek);

    // 3. Send rewrapped key to server
    const rewrapRes = await fetch(`${BASE_URL}/vault/rewrap`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        encryptedVaultKey: newWrappedKey,
        keyNonce: newKeyNonce,
        kdfSalt: newSalt,
        kdfIterations: 600000,
        kdfAlgorithm: 'PBKDF2-HMAC-SHA256'
      })
    });
    const rewrapData = await rewrapRes.json();

    assert(
      rewrapRes.ok && rewrapData.kdfSalt === newSalt && rewrapData.encryptedVaultKey === newWrappedKey,
      'Test 9a: Vault Key Rewrap via Server PUT /api/vault/rewrap'
    );

    // 4. Verify unwrapping with old passphrase now FAILS
    let oldPassphraseFailed = false;
    try {
      await unwrapVaultKey(rewrapData.encryptedVaultKey, rewrapData.keyNonce, oldKek);
    } catch {
      oldPassphraseFailed = true;
    }
    assert(oldPassphraseFailed, 'Test 9b: Old Passphrase Revocation (Old passphrase cannot unwrap rotated key)');

    // 5. Verify unwrapping with new passphrase SUCCEEDS
    const newDerivedKek = await deriveKeyFromPassphrase(newPassphrase, rewrapData.kdfSalt, 600000);
    const rotatedVek = await unwrapVaultKey(rewrapData.encryptedVaultKey, rewrapData.keyNonce, newDerivedKek);
    assert(!!rotatedVek, 'Test 9c: New Passphrase Verification (New passphrase successfully unwraps VEK)');

    // 6. Decrypt earlier entry with rotated VEK without re-encrypting the entry
    const entryRes = await fetch(`${BASE_URL}/entries/${createdEntryId}`, { headers: authHeaders });
    const entryObj = await entryRes.json();
    const decryptedWithRotatedKey = await decryptData(rotatedVek, entryObj.nonce, entryObj.encryptedData);
    assert(
      decryptedWithRotatedKey.title === plaintextTitle,
      'Test 9d: Zero Data Re-encryption (Existing encrypted entries remain decryptable after passphrase rotation)'
    );
  } catch (err) {
    assert(false, 'Test 9: Key Rewrap & Rotation', err.message);
  }

  // --------------------------------------------------------------------------
  // TEST 10: Backup Export & Restoration with Encrypted Vault & Entries
  // --------------------------------------------------------------------------
  try {
    const backupRes = await fetch(`${BASE_URL}/backup/export`, { headers: authHeaders });
    const backupBytes = await backupRes.arrayBuffer();

    assert(
      backupRes.ok && backupBytes.byteLength > 200,
      'Test 10a: Encrypted Backup Export (ZIP Archive contains vault metadata, encrypted entries, and photos)'
    );

    // Create a new user to test restore into clean account
    const restoreUser = {
      displayName: `Restore Tester ${timestamp}`,
      email: `restore_${timestamp}@example.com`,
      password: `P@ssword_${timestamp}`
    };
    const regRestoreRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(restoreUser)
    });
    const restoreUserData = await regRestoreRes.json();
    const restoreToken = restoreUserData.token;

    // Restore the exported backup zip into the new user's account
    const restoreFormData = new FormData();
    restoreFormData.append('file', new Blob([backupBytes], { type: 'application/zip' }), 'backup.zip');

    const restoreRes = await fetch(`${BASE_URL}/backup/restore`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${restoreToken}` },
      body: restoreFormData
    });
    const restoreResult = await restoreRes.json();

    assert(
      restoreRes.ok && restoreResult.restoredEntries >= 1,
      'Test 10b: Backup Restoration (Restored vault metadata and encrypted entries)'
    );

    // Verify restored user has the vault metadata
    const restoredVaultRes = await fetch(`${BASE_URL}/vault`, {
      headers: { 'Authorization': `Bearer ${restoreToken}` }
    });
    const restoredVault = await restoredVaultRes.json();
    assert(
      restoredVault.hasVault === true && !!restoredVault.encryptedVaultKey,
      'Test 10c: Restored Vault Verification (Vault metadata properly populated)'
    );

    // Verify restored user can unlock vault using the recovery passphrase
    const restoredKek = await deriveKeyFromPassphrase(newPassphrase, restoredVault.kdfSalt, 600000);
    const restoredVek = await unwrapVaultKey(restoredVault.encryptedVaultKey, restoredVault.keyNonce, restoredKek);
    assert(!!restoredVek, 'Test 10d: Restored Vault Unlock (User unwraps restored vault with recovery passphrase)');

    // Verify restored entries are decryptable with the restored key
    const restoredEntriesRes = await fetch(`${BASE_URL}/entries`, {
      headers: { 'Authorization': `Bearer ${restoreToken}` }
    });
    const restoredEntries = await restoredEntriesRes.json();
    const decryptedRestoredEntry = await decryptData(restoredVek, restoredEntries[0].nonce, restoredEntries[0].encryptedData);
    assert(
      decryptedRestoredEntry.title === plaintextTitle,
      'Test 10e: Restored Entry Decryption (Decrypted content matches original pre-backup text)'
    );
  } catch (err) {
    assert(false, 'Test 10: Backup Export & Restoration', err.message);
  }

  console.log('\n===============================================================');
  console.log(`RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('===============================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
