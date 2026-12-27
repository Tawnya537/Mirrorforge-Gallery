import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8'));

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules enforces verified users and prevents email spoofing for admin', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isAdmin\(\)\s*\{\s*return isVerifiedUser\(\)/);
});

test('firestore.rules secures every collection declared in firebase-blueprint.json', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.includes('/artworks/{artworkId}'));
  assert.ok(paths.includes('/entries/{entryId}'));
  assert.ok(paths.includes('/creators/{creatorId}'));
  assert.match(rulesText, /match \/artworks\/\{artworkId\}/);
  assert.match(rulesText, /match \/entries\/\{entryId\}/);
  assert.match(rulesText, /match \/creators\/\{creatorId\}/);
  assert.match(rulesText, /match \/admins\/\{adminId\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules enforces Dirty Dozen invariants across artworks and entries', () => {
  assert.match(rulesText, /incoming\(\)\.authorId == request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.authorId == existing\(\)\.authorId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /isValidStudioEntry\(incoming\(\)\)/);
  assert.match(rulesText, /data\.entryType in \['project', 'article', 'idea'\]/);
  assert.match(rulesText, /steps\.size\(\) <= 12/);
  assert.match(rulesText, /tags\.size\(\) <= 10/);
  assert.match(rulesText, /allow list: if existing\(\)\.visibility == 'public'/);
});
