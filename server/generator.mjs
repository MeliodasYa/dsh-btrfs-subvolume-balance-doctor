function parseKv(input, allowedKeys) {
  const out = {};
  const raw = String(input || "").trim();
  if (!raw) return { ok: true, kv: out };
  for (const part of raw.split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx <= 0 || idx === part.length - 1) return { ok: false, error: "Invalid token (expected key=value): " + part };
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!allowedKeys.has(k)) return { ok: false, error: "Unknown key: " + k };
    if (Object.prototype.hasOwnProperty.call(out, k)) return { ok: false, error: "Duplicate key: " + k };
    out[k] = v;
  }
  return { ok: true, kv: out };
}
function parseBool(v, fallback) {
  if (v === undefined) return { ok: true, val: fallback };
  const s = String(v).toLowerCase();
  if (s === "true") return { ok: true, val: true };
  if (s === "false") return { ok: true, val: false };
  return { ok: false, error: "Expected boolean true|false, got: " + v };
}
const ALLOWED = new Set(["mountPoint", "subvol", "profile", "compress", "usageThreshold"]);
const VALID_PROFILE = new Set(["raid1", "raid1c3", "raid1c4", "raid10", "dup"]);
const VALID_COMP = new Set(["zstd:1", "zstd:3", "lz4", "lzo"]);
export function generate({ input = "mountPoint=/srv/data subvol=@data profile=raid1 compress=zstd:3 usageThreshold=50" } = {}) {
  const parsed = parseKv(input, ALLOWED);
  if (!parsed.ok) return parsed;
  const kv = parsed.kv;
  const mountPoint = String(kv.mountPoint || "/srv/data").trim();
  const subvol = String(kv.subvol || "@data").trim();
  const profile = String(kv.profile || "raid1").trim().toLowerCase();
  const compress = String(kv.compress || "zstd:3").trim().toLowerCase();
  const usageThreshold = Number(kv.usageThreshold || 50);
  if (!/^\/(?:srv|mnt|var\/lib|data)\/[a-z0-9._/-]+$/i.test(mountPoint) || /\.\./.test(mountPoint)) {
    return { ok: false, error: "mountPoint must be a clean absolute path under /srv, /mnt, /var/lib, or /data." };
  }
  if (!/^@[a-z0-9._-]{1,31}$/i.test(subvol)) return { ok: false, error: "subvol must start with '@' (e.g. @data)." };
  if (!VALID_PROFILE.has(profile)) return { ok: false, error: "profile must be raid1|raid1c3|raid1c4|raid10|dup (never raid5/raid6/single)." };
  if (!VALID_COMP.has(compress)) return { ok: false, error: "compress must be zstd:1|zstd:3|lz4|lzo." };
  if (!Number.isInteger(usageThreshold) || usageThreshold < 10 || usageThreshold > 75) {
    return { ok: false, error: "usageThreshold must be an integer 10..75." };
  }
  const metaUsage = Math.max(10, Math.min(35, Math.floor(usageThreshold * 0.6)));
  const lines = [
    "#!/usr/bin/env bash",
    "set -euo pipefail",
    "mkfs.btrfs -d " + profile + " -m " + profile + " /dev/disk/by-id/nvme-btrfs0 /dev/disk/by-id/nvme-btrfs1",
    "# /etc/fstab entry:",
    "# UUID=11111111-2222-3333-4444-555555555555 " + mountPoint + " btrfs noatime,compress=" + compress + ",space_cache=v2,discard=async,subvol=" + subvol + " 0 0",
    "mount -t btrfs -o noatime,compress=" + compress + ",space_cache=v2,discard=async,subvol=" + subvol + " /dev/disk/by-id/nvme-btrfs0 " + mountPoint,
    "btrfs balance start -dusage=" + usageThreshold + " -dlimit=10 -musage=" + metaUsage + " -mlimit=5 " + mountPoint,
    "btrfs scrub start -Bd " + mountPoint,
  ];
  return { ok: true, mountPoint, subvol, profile, compress, usageThreshold, code: lines.join("\n") + "\n" };
}
