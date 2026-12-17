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

test('a restored activity exposes the new widget deep link to Linking before RN delivery', () => {
  const assert = require('node:assert/strict');
  const dir = path.join(__dirname, '../plugins');
  const fixture = {
    path: path.join(dir, 'MainActivity.kt'),
    contents: 'package com.remi.cookbook.v4.phasezero\nclass MainActivity : ReactActivity() {\n          ){})\n}',
  };
  const config = {
    withMainActivity: (_, apply) => apply({ modResults: fixture }),
    withMainApplication: () => {},
    withAppBuildGradle: () => {},
  };
  const mod = { exports: {} };
  const code = fs.readFileSync(path.join(dir, 'with-embedded-android.js'), 'utf8');
  new Function('module','__dirname','require',code)(mod, dir, id => {
    if (id === 'expo/config-plugins') return config;
    if (id === 'node:fs') return { readFileSync: fs.readFileSync, writeFileSync() {} };
    return require(id);
  });
  mod.exports({});
  const once = fixture.contents;
  mod.exports({});
  assert.equal(fixture.contents, once);
  assert.equal(once.match(/override fun onNewIntent/g)?.length, 1);
  assert.match(once, /intent.action == android.content.Intent.ACTION_VIEW &&\s*intent.data\?\.scheme == "remi-v4" && intent.data\?\.host == "widget-open"\) \{\s*setIntent\(intent\)\s*\}\s*super.onNewIntent\(intent\)/);
  assert.match(once, /ReactActivityOwner\.release/);
});
