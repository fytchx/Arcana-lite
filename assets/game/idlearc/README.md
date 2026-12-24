# IdleArc game art

Official IdleArc artwork used by Arcana Lite. Kept separate from Arcana's own SVG icon pack in `assets/icons/`.

## Sources

- **IdleArc 1.4.5 (Android, versionCode 202, `base.apk`)**, supplied by Zane as `IdleArc-1.4.5-ArcanaLite-No-Skins.zip`:
  `items/` (gear, talismans, torches, gems, materials), `pets/`, `classes/skills/`, `icons/`. Original bytes. See `asset-manifest.json` (hashes, sizes, APK paths).
- **Live web build, https://idlearc.com/app/ (read 2026-12-24)**, art the 1.4.5 APK lacked:
  `trinkets/`, `monsters/`, `bosses/`, `biomes/`, `constellations/`, `starbreaker/`, `skills/`, plus `pet_egg`, `pet_shard`, `ruby`, `coin`, `passive_point`.
  `monsters/`, `bosses/` and `biomes/` are resized to 384 px WebP for phones; everything else is original bytes.

## Not included

- Skins and seasonal event art (Halloween, Winter, Black Friday).
- Tower, combat effects, guild hall, dungeon, raid and season-pass art (not used by the site yet; available from the live build if needed).
- Season 3 monster materials (Shade Ash, Voidflame Brand, etc.) have no image in either source.

Paths: `assets/game/idlearc/images/<category>/<slug>.webp`.
