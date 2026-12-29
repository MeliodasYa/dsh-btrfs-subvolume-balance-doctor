import path from "node:path";

const EXTS = new Set([
  ".js", ".mjs", ".cjs", ".ts", ".json", ".yml", ".yaml", ".sh", ".bash",
  ".caddy", ".vcl", ".conf", ".cfg", ".ini", ".toml", ".env",
  ".vol", ".crush", ".txt", ".service", ".timer", ".socket", ".unit", ".params", ".rules",
]);
const BASENAMES = new Set([
  "caddyfile", "default.vcl", "varnish.params", "ceph.conf", "crush.txt",
  "glusterd.vol", "fstab", "zfs.conf", "lvm.conf", "mdadm.conf", "sysctl.conf",
  "minio.env", "corosync.conf", "datacenter.cfg", "resources.cfg", "groups.cfg",
  "vm_config.json", "firecracker.json", "config.toml", "hosts.toml", "seccomp.json",
  "dockerfile", "makefile",
]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  if (BASENAMES.has(base)) return true;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext, fileLabel = "") {
  let src = String(text || "");
  const lower = String(ext || "").toLowerCase();
  const base = path.basename(String(fileLabel || "").toLowerCase());
  const isVcl = lower === ".vcl" || base === "default.vcl";
  const isSlashLang = isVcl || lower === ".js" || lower === ".mjs" || lower === ".cjs" || lower === ".ts";
  const isIniLike = lower === ".ini" || lower === ".service" || lower === ".timer" || lower === ".socket" || lower === ".unit" || base === "ceph.conf";

  if (isSlashLang) {
    src = src.replace(/(^|[ \t])\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  }

  return src.split(/\r?\n/).map((line) => {
    if (/^\s*#!/.test(line)) return line;
    if (/^\s*#/.test(line)) return "";
    if (isIniLike && /^\s*;/.test(line)) return "";
    let out = line;
    if (isSlashLang) {
      out = out.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
    }
    if (lower !== ".json") {
      out = out.replace(/(^|\s)#(?![!{]).*$/, "$1");
    }
    return out;
  });
}

export function scanText(rawText, fileLabel = "btrfs-maint.sh") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext, fileLabel);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  let fRaid56 = false, fBal = false, fCow = false, fMount = false, fScrub = false;

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (!fRaid56 && (/\b(?:mkfs\.btrfs|btrfs\s+balance)\b[^\n]*(?:-[dm]\s*raid[56]|[dm]convert=raid[56])\b/i.test(code) || /["']?profile["']?\s*[:=]\s*["']?raid[56]["']?/i.test(code))) {
      fRaid56 = true;
      push("BTRFS_RAID56_WRITE_HOLE_PROFILE", "CRITICAL", i, 0,
        "Btrfs RAID5/6 profile suffers from the write-hole corruption hazard and is unsuitable for production metadata/data.",
        "Use raid1, raid1c3, raid1c4, or raid10 profiles instead of raid5/raid6.");
    }
    if (!fBal && (/\bbtrfs\s+balance\s+start\b[^\n]*--full-balance\b/i.test(code) || (/\bbtrfs\s+balance\s+start\b/i.test(code) && !/(?:-dusage=|-musage=|-dlimit=|-mlimit=|-dvrange=|-dstripes=)/i.test(code)) || /\b(?:mkfs\.btrfs|btrfs\s+balance)\b[^\n]*(?:-m\s*single|mconvert=single)\b/i.test(code))) {
      fBal = true;
      push("BTRFS_UNFILTERED_BALANCE_OR_SINGLE_META", "HIGH", i, 0,
        "Unfiltered btrfs balance rewrites every block (wearing SSDs and stalling I/O), or metadata uses non-redundant single profile.",
        "Always filter balances with -dusage=50 -dlimit=10 -musage=30 -mlimit=5 and keep metadata on raid1/dup.");
    }
    if (!fCow && (/\b(?:nodatacow|nodatasum)\b/i.test(code) || /\bbtrfs\s+filesystem\s+defragment\b[^\n]*\s-[a-z]*r/i.test(code))) {
      fCow = true;
      push("BTRFS_NODATACOW_OR_SNAPSHOT_DEFRAG", "HIGH", i, 0,
        "Mount disables CoW/checksums globally (nodatacow/nodatasum) or recursive defrag unshares snapshot extents.",
        "Keep CoW checksums enabled globally, apply chattr +C only on dedicated DB directories, and avoid recursive defrag on snapshots.");
    }
    if (!fMount && (/(?:\bdiscard(?!=async)\b[^\n]*\bbtrfs\b|\bbtrfs\b[^\n]*\bdiscard(?!=async)\b)/i.test(code) || /\bspace_cache=v1\b/i.test(code) || /\bsubvolid=5\b/i.test(code))) {
      fMount = true;
      push("BTRFS_SYNC_DISCARD_OR_LEGACY_SPACECACHE", "MEDIUM", i, 0,
        "Btrfs mount uses synchronous discard stalls, deprecated space_cache=v1, or raw top-level subvolid=5.",
        "Mount named subvolumes (@data) with noatime,space_cache=v2,discard=async,compress=zstd:3.");
    }
    if (!fScrub && (/\bbtrfs\s+scrub\s+cancel\b/i.test(code) || /\bbtrfs\s+quota\s+enable\b/i.test(code) || /\b(?:TIMELINE_CLEANUP|NUMBER_CLEANUP)\s*=\s*["']?no["']?/i.test(code) || /\bSCRUB_ENABLED\s*=\s*["']?(?:false|no|0)["']?/i.test(code))) {
      fScrub = true;
      push("BTRFS_SCRUB_CANCELLED_OR_QUOTA_CLEANUP_OFF", "HIGH", i, 0,
        "Btrfs cancels scrubs, enables legacy heavy qgroups, or disables snapper snapshot cleanup.",
        "Run scheduled btrfs scrub start -Bd and enforce snapshot retention cleanup policies.");
    }
  }
  return findings;
}
