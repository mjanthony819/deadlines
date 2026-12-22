#!/usr/bin/env node
// Encrypt deadlines.src.json into deadlines.enc.json for the passcode-locked page.
//
//   node build.mjs                        # prompts for the passcode (hidden)
//   DEADLINES_PASS='...' node build.mjs   # passcode from the environment
//   node build.mjs --pass-file /path      # passcode from the first line of a file
//
// Optional: --src <file> --out <file>
//
// The passcode is never printed, logged or written anywhere. Only Node built-ins are used.

import { pbkdf2Sync, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ITERATIONS = 2000000;
const here = dirname(fileURLToPath(import.meta.url));

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : null;
}

function die(message) {
  process.stderr.write(message + "\n");
  process.exit(1);
}

function promptHidden(label) {
  return new Promise((done) => {
    const stdin = process.stdin;
    process.stdout.write(label);
    if (!stdin.isTTY) {
      let buf = "";
      stdin.setEncoding("utf8");
      stdin.on("data", (c) => (buf += c));
      stdin.on("end", () => done(buf.split("\n")[0]));
      return;
    }
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          process.stdout.write("\n");
          done(value);
          return;
        }
        if (ch === "\u0003") {
          process.stdout.write("\n");
          process.exit(130);
        }
        if (ch === "\u007f" || ch === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function getPasscode() {
  if (process.env.DEADLINES_PASS) return process.env.DEADLINES_PASS;
  const file = arg("--pass-file");
  if (file) return readFileSync(file, "utf8").split("\n")[0];
  return promptHidden("Passcode: ");
}

const src = resolve(here, arg("--src") || "deadlines.src.json");
const out = resolve(here, arg("--out") || "deadlines.enc.json");

let plaintext;
try {
  plaintext = readFileSync(src, "utf8");
  JSON.parse(plaintext);
} catch (err) {
  die(`Cannot read ${src}: ${err.message}\nCopy deadlines.src.example.json to deadlines.src.json and edit it.`);
}

const passcode = (await getPasscode()).trim();
if (passcode.length < 4) die("Passcode is too short.");
if (passcode.length < 8) {
  process.stderr.write("Note: a " + passcode.length + "-digit code gives weak protection against offline guessing;\n" +
    "anyone who downloads deadlines.enc.json can try every code. Fine for keeping the list out of casual view.\n");
}

const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(passcode, salt, ITERATIONS, 32, "sha256");

const cipher = createCipheriv("aes-256-gcm", key, iv);
const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final(), cipher.getAuthTag()]);

const envelope = {
  v: 1,
  alg: "AES-256-GCM",
  kdf: "PBKDF2-HMAC-SHA256",
  iter: ITERATIONS,
  salt: salt.toString("base64"),
  iv: iv.toString("base64"),
  ct: ct.toString("base64"),
};
writeFileSync(out, JSON.stringify(envelope, null, 2) + "\n");

// Round-trip check with the same passcode before declaring success.
const check = JSON.parse(readFileSync(out, "utf8"));
const checkKey = pbkdf2Sync(passcode, Buffer.from(check.salt, "base64"), check.iter, 32, "sha256");
const raw = Buffer.from(check.ct, "base64");
const decipher = createDecipheriv("aes-256-gcm", checkKey, Buffer.from(check.iv, "base64"));
decipher.setAuthTag(raw.subarray(raw.length - 16));
const back = Buffer.concat([decipher.update(raw.subarray(0, raw.length - 16)), decipher.final()]).toString("utf8");
if (!timingSafeEqual(Buffer.from(back, "utf8"), Buffer.from(plaintext, "utf8"))) die("Round-trip check failed; nothing usable was written.");

const items = (JSON.parse(plaintext).items || []).length;
process.stdout.write(
  `Encrypted ${items} items -> ${out}\n` +
  `${ITERATIONS} PBKDF2 iterations, ${Buffer.byteLength(JSON.stringify(envelope))} bytes. Round-trip verified.\n` +
  `Commit deadlines.enc.json only. deadlines.src.json stays out of git.\n`
);
