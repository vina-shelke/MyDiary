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
  exportVaultKey,
  importVaultKey,
  generateMemorablePassphrase,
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

async function runUnitTests() {
  console.log('===============================================================');
  console.log('   AUTOMATIC ENCRYPTION & SEAMLESS SESSION TEST SUITE          ');
  console.log('===============================================================\n');

  // Test 1: User Registration Password to KEK derivation (PBKDF2 600,000 rounds)
  const userPassword = 'CorrectHorseBatteryStaple#2026';
  const salt = generateSalt(32);
  const kek = await deriveKeyFromPassphrase(userPassword, salt, 600000);
  assert(kek && kek.algorithm.name === 'AES-GCM', 'Test 1: KEK derived with 600,000 PBKDF2 iterations');

  // Test 2: Auto-Initialization of VEK (AES-256-GCM) and wrapping with user's password KEK
  const vek = await generateVaultKey();
  const wrapped = await wrapVaultKey(vek, kek);
  const setupPayload = {
    encryptedVaultKey: wrapped.encryptedVaultKey,
    keyNonce: wrapped.keyNonce,
    kdfSalt: salt,
    kdfIterations: 600000
  };
  assert(
    setupPayload.encryptedVaultKey && setupPayload.keyNonce && setupPayload.kdfSalt,
    'Test 2: VEK wrapped with derived KEK on registration'
  );

  // Test 3: Auto-Unlock on login: Derive KEK from password + salt and unwrap VEK
  const loginKek = await deriveKeyFromPassphrase(userPassword, setupPayload.kdfSalt, 600000);
  const unwrappedVek = await unwrapVaultKey(setupPayload.encryptedVaultKey, setupPayload.keyNonce, loginKek);
  assert(unwrappedVek && unwrappedVek.algorithm.name === 'AES-GCM', 'Test 3: Auto-unlock VEK on login using account password');

  // Test 4: Tab session persistence: export raw key for sessionStorage and re-import
  const exportedB64 = await exportVaultKey(unwrappedVek);
  assert(typeof exportedB64 === 'string' && exportedB64.length === 44, 'Test 4a: Export VEK to 256-bit base64 for sessionStorage');
  const restoredVek = await importVaultKey(exportedB64);
  assert(restoredVek && restoredVek.algorithm.name === 'AES-GCM', 'Test 4b: Import VEK from sessionStorage base64 on tab refresh');

  // Test 5: Automatic Diary Entry Encryption (Title, Content, Tags)
  const plainDiary = {
    title: 'Autumn Rain in Paris',
    content: 'The leaves were golden amber and the rain whispered against the window glass.',
    tags: ['travel', 'reflections', 'autumn']
  };

  const encryptedData = await encryptData(restoredVek, plainDiary);
  assert(
    encryptedData.encryptedData && encryptedData.nonce,
    'Test 5a: Diary entry encrypted with restored session key'
  );
  assert(
    !encryptedData.encryptedData.includes('Autumn Rain') && !encryptedData.encryptedData.includes('golden amber'),
    'Test 5b: Zero plaintext in encrypted payload'
  );

  // Test 6: Diary Entry Decryption Round-Trip
  const decryptedDiary = await decryptData(restoredVek, encryptedData.encryptedData, encryptedData.nonce);
  assert(
    decryptedDiary.title === plainDiary.title &&
    decryptedDiary.content === plainDiary.content &&
    decryptedDiary.tags.join(',') === plainDiary.tags.join(','),
    'Test 6: Diary entry decrypted perfectly round-trip'
  );

  // Test 7: Multi-modal binary attachments (Voice audio, Drawings, Photos)
  const sampleAudioBytes = new Uint8Array([0x4F, 0x67, 0x67, 0x53, 0x00, 0x02, 0x00, 0x00, 0x20, 0x21]); // Fake Ogg Opus
  const encryptedAudio = await encryptBinary(restoredVek, sampleAudioBytes);
  assert(encryptedAudio.ciphertextBuffer && encryptedAudio.nonce, 'Test 7a: Binary attachment encrypted');
  const decryptedAudioBytes = await decryptBinary(restoredVek, encryptedAudio.nonce, encryptedAudio.ciphertextBuffer);
  assert(
    new Uint8Array(decryptedAudioBytes).every((b, i) => b === sampleAudioBytes[i]),
    'Test 7b: Binary attachment decrypted perfectly round-trip'
  );

  // Test 8: Legacy Entry Migration Simulation
  // Older unencrypted entries have plaintext in title/content and isEncrypted: false
  const legacyEntry = {
    id: 999,
    title: 'A legacy diary note before automatic encryption',
    content: 'This was saved in plaintext long ago.',
    tags: ['legacy'],
    isEncrypted: false,
    photos: []
  };

  // Safe migration: Encrypt title, content, tags and update isEncrypted: true
  const migratedPayload = await encryptData(restoredVek, {
    title: legacyEntry.title,
    content: legacyEntry.content,
    tags: legacyEntry.tags
  });
  const migratedEntry = {
    ...legacyEntry,
    encryptedData: migratedPayload.encryptedData,
    nonce: migratedPayload.nonce,
    isEncrypted: true,
    title: null,
    content: null
  };

  assert(
    migratedEntry.isEncrypted === true && migratedEntry.title === null && migratedEntry.encryptedData,
    'Test 8a: Legacy entry migrated to ciphertext with plaintext cleared'
  );

  const decryptedMigrated = await decryptData(restoredVek, migratedEntry.encryptedData, migratedEntry.nonce);
  assert(
    decryptedMigrated.title === legacyEntry.title && decryptedMigrated.content === legacyEntry.content,
    'Test 8b: Migrated entry decrypts to original legacy content'
  );

  // Test 9: Recovery card memorable passphrase generation
  const phrase = generateMemorablePassphrase();
  const parts = phrase.split('-');
  assert(parts.length === 6 && !isNaN(parseInt(parts[5], 10)), 'Test 9: Emergency recovery card passphrase generates 5 memorable words + number');

  console.log('\n===============================================================');
  console.log(`RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('===============================================================');

  if (failed > 0) process.exit(1);
}

runUnitTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
