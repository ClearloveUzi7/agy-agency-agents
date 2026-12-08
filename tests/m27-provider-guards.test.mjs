// M27 — lib/providers.mjs 的三道安全闸门
//
// 这三条都在代码里写得很清楚，但此前没有任何测试：
//   1. 换 baseUrl 到另一个 origin 而不重新输入 key → 拒绝（存着的 key 不能被发往新主机）
//   2. baseUrl 不得内嵌账号密码，也不得把密钥塞在 query string 里
//   3. 落盘是「临时文件 + rename」，且 POSIX 上权限 0600
//
// 为什么值得单独一个套件：这三条守的是「用户把 API key 交给插件」这件事的边界。
// 它们坏掉的症状不是报错，而是**静默把 key 发到一个新地址**——用户永远看不见。
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";

import {
  deleteProvider,
  getProviderSecret,
  getProvidersFilePath,
  loadProviders,
  maskApiKey,
  upsertProvider,
} from "../lib/providers.mjs";

const HOME = "https://api.example.com/v1";
const ELSEWHERE = "https://elsewhere.example.net/v1";
const KEY = "{{SECRET_5c9nqvyu}}";

describe("M27 provider guards", () => {
  let tempDir;
  let prevDataDir;

  beforeEach(() => {
    prevDataDir = process.env.AGY_AGENCY_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "agy-m27-providers-"));
    process.env.AGY_AGENCY_DATA_DIR = tempDir;
    upsertProvider({
      id: "ch",
      name: "Channel",
      protocol: "openai",
      baseUrl: HOME,
      apiKey: KEY,
      model: "m",
    });
  });

  afterEach(() => {
    if (prevDataDir === undefined) {
      delete process.env.AGY_AGENCY_DATA_DIR;
    } else {
      process.env.AGY_AGENCY_DATA_DIR = prevDataDir;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const onDisk = () => fs.readFileSync(getProvidersFilePath(), "utf8");

  it("refuses to carry a stored key to a different origin, and changes nothing when it refuses", () => {
    const before = onDisk();

    assert.throws(
      () => upsertProvider({ id: "ch", baseUrl: ELSEWHERE }),
      /never sent to a new host/i,
    );
    assert.equal(onDisk(), before, "a refused update must not rewrite the file");
    assert.equal(getProviderSecret("ch"), KEY, "the stored key still belongs to the old host");

    // 把面板回传的掩码当新 key 交回来，也算「没重新输入」
    assert.throws(
      () => upsertProvider({ id: "ch", baseUrl: ELSEWHERE, apiKey: maskApiKey(KEY) }),
      /never sent to a new host/i,
    );
    assert.equal(onDisk(), before);

    // 真给一把新 key 才放行，并且 key 被换掉
    upsertProvider({ id: "ch", baseUrl: ELSEWHERE, apiKey: "{{SECRET_53ms43eu}}" });
    const [record] = loadProviders();
    assert.equal(record.baseUrl, ELSEWHERE);
    assert.equal(getProviderSecret("ch"), "{{SECRET_53ms43eu}}");
  });

  it("still allows a path change on the same origin without re-entering the key", () => {
    const updated = upsertProvider({
      id: "ch",
      baseUrl: "https://api.example.com/v2",
    });

    assert.equal(updated.baseUrl, "https://api.example.com/v2");
    assert.equal(getProviderSecret("ch"), KEY, "same host means the key may stay");
  });

  it("rejects a baseUrl that embeds credentials", () => {
    assert.throws(
      () =>
        upsertProvider({
          id: "leaky",
          protocol: "openai",
          baseUrl: "https://user:pass@api.example.com/v1",
          apiKey: "k-1234",
        }),
      /must not embed credentials/i,
    );
    assert.equal(loadProviders().length, 1, "the rejected channel is not created");
  });

  it("rejects a baseUrl that hides the secret in its query string", () => {
    const names = [
      "key",
      "api_key",
      "api-key",
      "apikey",
      "token",
      "access_token",
      "auth",
      "authorization",
      "signature",
      "sig",
      "password",
      "secret",
      "client_secret",
      "API_KEY",
    ];

    for (const name of names) {
      assert.throws(
        () =>
          upsertProvider({
            id: "leaky",
            protocol: "openai",
            baseUrl: `https://api.example.com/v1?${name}=abc`,
            apiKey: "k-1234",
          }),
        /query string/i,
        `?${name}= must be refused`,
      );
    }

    // 普通参数不该被误伤
    const ok = upsertProvider({
      id: "regional",
      protocol: "openai",
      baseUrl: "https://api.example.com/v1?region=eu",
      apiKey: "k-5678",
    });
    assert.equal(ok.baseUrl, "https://api.example.com/v1?region=eu");
  });

  it("rejects schemes other than http and https, and strips trailing slashes", () => {
    for (const baseUrl of ["ftp://api.example.com/v1", "file:///tmp/x", "api.example.com/v1"]) {
      assert.throws(
        () => upsertProvider({ id: "bad", protocol: "openai", baseUrl, apiKey: "k" }),
        /baseUrl|URL/i,
        `${baseUrl} must be refused`,
      );
    }

    const stripped = upsertProvider({
      id: "slashes",
      protocol: "openai",
      baseUrl: "https://api.example.com/v1///",
      apiKey: "k-9999",
    });
    assert.equal(stripped.baseUrl, "https://api.example.com/v1");
  });

  it("writes atomically, owner-only where the platform has modes, and leaves nothing behind", () => {
    assert.deepEqual(
      fs.readdirSync(tempDir),
      ["providers.json"],
      "no .tmp siblings survive a successful write",
    );

    const raw = onDisk();
    assert.ok(raw.endsWith("\n"), "the file ends with a newline");
    assert.ok(raw.includes('\n  {\n'), "stored as indented JSON, not one long line");

    const parsed = JSON.parse(raw);
    assert.ok(Array.isArray(parsed), "written as a bare array");
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].apiKey, KEY, "the plaintext key is on disk, not a mask");

    // Windows ignores POSIX modes, so this half only means anything on Linux/macOS — which is
    // where CI runs it. Kept inside the test rather than `skip`ped so the suite reports no gaps.
    if (process.platform !== "win32") {
      const mode = fs.statSync(getProvidersFilePath()).mode & 0o777;
      assert.equal(mode.toString(8), "600", "an API key file must not be readable by others");
    }
  });

  it("returns false and leaves the file byte-identical when a delete finds nothing", () => {
    const before = onDisk();
    assert.equal(deleteProvider("does-not-exist"), false);
    assert.equal(onDisk(), before);
  });

  it("never hands plaintext to a caller that did not ask for secrets", () => {
    assert.equal(onDisk().includes(KEY), true, "precondition: the key is on disk");

    for (const record of loadProviders()) {
      assert.equal("apiKey" in record, false);
      assert.equal(JSON.stringify(record).includes(KEY), false);
      assert.equal(record.hasApiKey, true);
    }

    assert.equal(loadProviders({ includeSecrets: true })[0].apiKey, KEY);
    assert.equal(getProviderSecret("ch"), KEY);
  });
});
