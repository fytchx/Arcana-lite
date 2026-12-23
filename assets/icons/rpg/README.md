# Arcana Lite RPG icon set

24 original, editable 24×24 SVG outline icons for guides, tools and reference pages. Every icon has a transparent background and uses `stroke="currentColor"`; no fixed palette or raster dependency is embedded.

## Color with CSS

Use CSS masks to color external SVGs:

```html
<span class="rpg-icon rpg-icon--flame" aria-hidden="true"></span>
```

```css
.rpg-icon { display:inline-block; width:1.4rem; height:1.4rem; background:currentColor; -webkit-mask:var(--icon) center/contain no-repeat; mask:var(--icon) center/contain no-repeat; }
.rpg-icon--flame { --icon:url('/assets/icons/rpg/flame.svg'); color:#e58a45; }
.rpg-icon--sword { --icon:url('/assets/icons/rpg/sword.svg'); color:#c5cbd3; }
```

For inline SVG, `currentColor` inherits directly. See `preview.html` for a live color-picker gallery. These are original Arcana UI icons, not official IdleArc game artwork.

- `sword.svg`
- `greatsword.svg`
- `dual-blades.svg`
- `shield.svg`
- `helmet.svg`
- `chestplate.svg`
- `boots.svg`
- `ring.svg`
- `amulet.svg`
- `spell-tome.svg`
- `scroll.svg`
- `unequipped.svg`
- `flame.svg`
- `lightning.svg`
- `frost.svg`
- `poison.svg`
- `skull.svg`
- `target.svg`
- `heart.svg`
- `mana.svg`
- `paw.svg`
- `potion.svg`
- `anvil.svg`
- `rune.svg`
