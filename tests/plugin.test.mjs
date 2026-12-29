import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 Btrfs maintenance flaws and ignores comments/clean config", () => {
  const dirty = [
    "mkfs.btrfs -d raid5 -m raid5 /dev/nvme0n1 /dev/nvme1n1 /dev/nvme2n1",
    "btrfs balance start --full-balance /srv/data",
    "UUID=abc /srv/data btrfs nodatacow,discard,space_cache=v1,subvolid=5 0 0",
    "btrfs quota enable /srv/data",
  ].join("\n");
  assert.equal(new Set(scanText(dirty, "btrfs-maint.sh").map((f) => f.ruleId)).size, 5);
  const commented = dirty.split("\n").map((l) => "# " + l).join("\n");
  assert.equal(scanText(commented, "btrfs-maint.sh").length, 0);
  assert.equal(scanText(generate().code, "btrfs-maint.sh").length, 0);
});

test("generator validates strict Btrfs params and emits clean plan", () => {
  assert.equal(generate({ input: "badtoken" }).ok, false);
  assert.equal(generate({ input: "unknownKey=1" }).ok, false);
  assert.equal(generate({ input: "profile=raid5" }).ok, false);
  assert.equal(generate({ input: "subvol=data" }).ok, false);
  const res = generate({ input: "mountPoint=/mnt/archive subvol=@archive profile=raid1c3 compress=zstd:1 usageThreshold=40" });
  assert.equal(res.ok, true);
  assert.equal(res.code.includes("discard=async"), true);
  assert.equal(res.code.includes("-dusage=40 -dlimit=10"), true);
  assert.equal(scanText(res.code, "btrfs-maint.sh").length, 0);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({ inject: (deps, fn) => {
    if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
    if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
  }});
  let status = 0; const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-btrfs-subvolume-balance-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-btrfs-subvolume-balance-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
