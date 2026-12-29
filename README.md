# dsh-btrfs-subvolume-balance-doctor

Zero-token Btrfs subvolume & maintenance auditor: flags unstable RAID5/6 profiles, unfiltered full balances or single metadata, global nodatacow/nodatasum or recursive snapshot defrag, sync discard or space_cache=v1/subvolid=5 mounts, and cancelled scrubs or unbounded qgroups.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `btrfs_subvolume_balance_doctor_scan`: Scan fstab, scripts, snapper configs, and systemd timers for Btrfs RAID5/6, unfiltered balance, nodatacow/snapshot defrag, sync discard/space_cache=v1, and scrub/quota pitfalls.
- `btrfs_subvolume_balance_doctor_generate_config`: Generate safe Btrfs mount & filtered balance plan from 'mountPoint=/srv/data subvol=@data profile=raid1 compress=zstd:3 usageThreshold=50'.

## Develop

```bash
npm run check
```

## License

MIT
