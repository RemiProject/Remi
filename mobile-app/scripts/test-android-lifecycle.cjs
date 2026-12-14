const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

test('late Expo pause or destroy cannot release a newer React host owner', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'remi-owner-'));
  try {
    const source = path.join(__dirname, '../plugins/ReactActivityOwner.java');
    const fixture = path.join(dir, 'LifecycleTest.java');
    fs.writeFileSync(fixture, `package com.remi.cookbook.v4;
      public class LifecycleTest {
        public static void main(String[] args) {
          Object a = new Object(), b = new Object();
          assert !ReactActivityOwner.release(a);
          ReactActivityOwner.resume(a);
          ReactActivityOwner.resume(b);
          assert !ReactActivityOwner.release(a);
          assert ReactActivityOwner.release(b);
          assert !ReactActivityOwner.release(b);
          ReactActivityOwner.resume(a);
          assert ReactActivityOwner.release(a);
        }
      }`);
    execFileSync('javac', ['-d', dir, source, fixture]);
    execFileSync('java', ['-ea', '-cp', dir, 'com.remi.cookbook.v4.LifecycleTest']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
