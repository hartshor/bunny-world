// js/sprites.js — High-Detail Painted Background & Transparent Sprite Preloader for BunnyWorld
(function () {
  const MANIFEST = {
    // Painted Widescreen Backgrounds (960x420) — Day & Night
    bg_playground: 'assets/bg_playground.jpg',
    bg_playground_night: 'assets/bg_playground_night.jpg',
    bg_house: 'assets/bg_house.jpg',
    bg_house_night: 'assets/bg_house_night.jpg',
    bg_shop: 'assets/bg_shop.jpg',
    bg_cave: 'assets/bg_cave.jpg',
    bg_savannah: 'assets/bg_savannah.jpg',
    bg_savannah_night: 'assets/bg_savannah_night.jpg',
    bg_savannah_village: 'assets/bg_savannah_village.jpg',
    bg_savannah_village_night: 'assets/bg_savannah_village_night.jpg',
    bg_forest: 'assets/bg_forest.jpg',
    bg_forest_night: 'assets/bg_forest_night.jpg',
    bg_workbench_dungeon: 'assets/bg_workbench_dungeon.jpg',

    // Transparent Character, Creature, Prop & Boss Sprites (facing RIGHT or FORWARD)
    sprite_grownup: 'assets/sprite_grownup.png',
    sprite_bunny: 'assets/sprite_bunny.png',
    sprite_evil_bunny: 'assets/sprite_evil_bunny.png',
    sprite_bedbug: 'assets/sprite_bedbug.png',
    sprite_dragon: 'assets/sprite_dragon.png',
    sprite_lion_boss: 'assets/sprite_lion_boss.png',
    sprite_cave_boss: 'assets/sprite_cave_boss.png',
    sprite_coal_vein: 'assets/sprite_coal_vein.png',
    sprite_diamond_vein: 'assets/sprite_diamond_vein.png',
    sprite_iron_vein: 'assets/sprite_iron_vein.png',
    sprite_minecart: 'assets/sprite_minecart.png',
    sprite_shopkeeper: 'assets/sprite_shopkeeper.png',
    sprite_elder: 'assets/sprite_elder.png',
    sprite_bat: 'assets/sprite_bat.png',
    sprite_plant: 'assets/sprite_plant.png',
    sprite_spider: 'assets/sprite_spider.png',
    sprite_zombie: 'assets/sprite_zombie.png',
    sprite_skeleton: 'assets/sprite_skeleton.png',
    sprite_slime: 'assets/sprite_slime.png',
    sprite_hyena: 'assets/sprite_hyena.png',
    sprite_scorpion: 'assets/sprite_scorpion.png',
    sprite_arctic_fox: 'assets/sprite_arctic_fox.png',
    sprite_apple_tree: 'assets/sprite_apple_tree.png',
    sprite_slide_boss: 'assets/sprite_slide_boss.png',
    sprite_forest_boss: 'assets/sprite_forest_boss.png',
    sprite_werewolf: 'assets/sprite_werewolf.png',
    sprite_shop_counter: 'assets/sprite_shop_counter.png',
    sprite_pedestal: 'assets/sprite_pedestal.png',
    sprite_snack_jar: 'assets/sprite_snack_jar.png',
    sprite_sign_arrow: 'assets/sprite_sign_arrow.png',
    sprite_secret_stairs: 'assets/sprite_secret_stairs.png',
    sprite_evil_stairs: 'assets/sprite_evil_stairs.png',
    sprite_stone_arch: 'assets/sprite_stone_arch.png',
    sprite_sealed_gate: 'assets/sprite_sealed_gate.png',
    sprite_sunlit_arch: 'assets/sprite_sunlit_arch.png'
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
