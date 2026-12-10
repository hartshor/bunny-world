// js/sprites.js — High-Detail Painted Background & Transparent Sprite Preloader for BunnyWorld
(function () {
  const MANIFEST = {
    // Painted Widescreen Backgrounds (960x420)
    bg_playground: 'assets/bg_playground.jpg',
    bg_house: 'assets/bg_house.jpg',
    bg_shop: 'assets/bg_shop.jpg',
    bg_cave: 'assets/bg_cave.jpg',
    bg_savannah: 'assets/bg_savannah.jpg',
    bg_savannah_village: 'assets/bg_savannah_village.jpg',
    bg_forest: 'assets/bg_forest.jpg',
    bg_workbench_dungeon: 'assets/bg_workbench_dungeon.jpg',

    // Transparent Character, Creature & Boss Sprites (facing RIGHT)
    sprite_grownup: 'assets/sprite_grownup.png',
    sprite_bunny: 'assets/sprite_bunny.png',
    sprite_evil_bunny: 'assets/sprite_evil_bunny.png',
    sprite_bedbug: 'assets/sprite_bedbug.png',
    sprite_dragon: 'assets/sprite_dragon.png',
    sprite_lion_boss: 'assets/sprite_lion_boss.png',
    sprite_cave_boss: 'assets/sprite_cave_boss.png'
  };

  const cache = {};
  const ready = {};

  Object.keys(MANIFEST).forEach((key) => {
    const img = new Image();
    img.onload = () => {
      ready[key] = true;
    };
    img.onerror = () => {
      ready[key] = false;
    };
    img.src = MANIFEST[key];
    cache[key] = img;
  });

  window.BunnySprites = {
    keys: Object.keys(MANIFEST),
    get(key) {
      const img = cache[key];
      if (img && (ready[key] || (img.complete && img.naturalWidth > 0))) {
        return img;
      }
      return null;
    },
    isReady(key) {
      return Boolean(this.get(key));
    },
    allLoaded() {
      return Object.keys(MANIFEST).every((k) => this.isReady(k));
    }
  };
})();
