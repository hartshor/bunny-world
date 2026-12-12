// js/world.js — Rooms, Hotspots, Inventory Items, Puzzles, Shop & Dungeon Data
(function () {
  const ITEMS = {
    sap_1: {
      id: 'sap_1',
      name: 'Tree Sap (1/3)',
      look: 'One sticky glob of palm tree sap. I need more sap by hitting other palm trees to make proper glue!'
    },
    sap_2: {
      id: 'sap_2',
      name: 'Tree Sap (2/3)',
      look: 'Two globs of sticky golden sap! Just one more sap-oozing palm tree and I\'ll have enough for Glue.'
    },
    glue: {
      id: 'glue',
      name: 'Tree-Sap Glue',
      look: 'A full jar of super-sticky Tree-Sap Glue harvested from palm trees! Ready to glue potion parts together on my Workbench.'
    },
    electronics: {
      id: 'electronics',
      name: 'Littered Electronics',
      look: 'A tangled circuit board and busted handheld somebody littered in the cave. Gross... yet scientifically useful!'
    },
    coal: {
      id: 'coal',
      name: 'Coal',
      look: 'A solid chunk of dark cave coal. Great for stabilizing weird homemade cloning energy.'
    },
    iron: {
      id: 'iron',
      name: 'Iron',
      look: 'A heavy, gleaming chunk of pure cave iron ore!'
    },
    potion: {
      id: 'potion',
      name: 'Bunny Potion',
      look: 'A shimmering, bubbling potion made by pushing Iron, Coal, and Littered Electronics together with Tree-Sap Glue! What could possibly go wrong?'
    },
    sharp_iron: {
      id: 'sharp_iron',
      name: 'Sharp Iron',
      look: 'Razor-sharp, pointy iron shards mined from the cave! Sharp enough to chop down a palm tree for wood AND spear that grumpy cave bat!'
    },
    wood: {
      id: 'wood',
      name: 'Palm Wood',
      look: 'Sturdy palm timber chopped down with Sharp Iron! Perfect for crafting a sword handle.'
    },
    bat_goop: {
      id: 'bat_goop',
      name: 'Bat Goop',
      look: 'Super-strong sticky Bat Goop dropped by the defeated cave bat! Great for gluing a sword together.'
    },
    tape: {
      id: 'tape',
      name: 'Duct Tape',
      look: 'Heavy-duty silver Duct Tape from Rocky\'s Shop! Holds homemade swords together like magic.'
    },
    sword: {
      id: 'sword',
      name: 'Iron Sword',
      look: 'My handcrafted Iron Sword — Sharp Iron + Palm Wood + Bat Goop + Duct Tape! Strong enough to mine Diamonds and battle dungeon monsters!'
    },
    diamonds: {
      id: 'diamonds',
      name: 'Cave Diamonds',
      look: 'Sparkling pure Cave Diamonds mined out of rock with my Iron Sword! Rocky at the Shop will trade his Knight Shield for these!'
    },
    shield: {
      id: 'shield',
      name: 'Knight Shield',
      look: 'A royal blue & gold Knight Shield bought from Rocky\'s Shop! Blocks plants, werewolves, and mini spiders (but watch out—the Big Cave Monster smashes right through shields!).'
    },
    bow: {
      id: 'bow',
      name: 'Bow & Arrows',
      look: 'Dropped by the dungeon mini spiders! Press E or click 🏹 SHOOT to fire an arrow. Shooting the Big Cave Monster freezes him in fear so I can strike him twice with my Sword!'
    },
    dart: {
      id: 'dart',
      name: 'Slide Darts',
      look: 'Found in the Treasure Chest after beating the Mini Slime Bosses! Press R or click 🎯 DART to throw a dart at the Slide Boss, then strike him with your Sword!'
    },
    reflect_shield: {
      id: 'reflect_shield',
      name: 'Reflect Shield',
      look: 'A radiant mirrored Reflect Shield that fell from the ceiling in the Arctic Fox Chamber! Block the Savannah Boss\'s Slimeball attacks to reflect them right back and FREEZE him!'
    },
    boomerang: {
      id: 'boomerang',
      name: 'Forest Boomerang',
      look: 'Appeared right in my inventory after defeating the Apple-Launching Tree! Press T (or click 🪃 BOOMERANG) to hit the Rolling Forest Boss and stop him rolling!'
    },
    water_gun: {
      id: 'water_gun',
      name: 'Water Gun',
      look: 'Dropped by the short Bed Bugs inside my Workbench! Press G (or click 🔫 WATER GUN) to squirt the Flying Dragon Boss and FREEZE him — then hit him ONCE with a Dart (R) before he defreezes!'
    }
  };

  function isSlideDungeonRoom(roomId) {
    return roomId === 'slide_1' || roomId === 'slide_2' || roomId === 'slide_3' || roomId === 'slide_4';
  }

  function isSavannahDungeonRoom(roomId) {
    return roomId === 'savannah_1' || roomId === 'savannah_2' || roomId === 'savannah_fox' || roomId === 'savannah_3';
  }

  function isForestDungeonRoom(roomId) {
    return roomId === 'forest_1' || roomId === 'forest_2';
  }

  function isWorkbenchDungeonRoom(roomId) {
    return roomId === 'wb_1' || roomId === 'wb_2';
  }

  function isFinalLairRoom(roomId) {
    return roomId === 'evil_bunny_lair';
  }

  function isDungeonRoom(roomId) {
    return (
      roomId === 'dungeon_1' ||
      roomId === 'dungeon_2' ||
      roomId === 'dungeon_spider' ||
      roomId === 'dungeon_3' ||
      isSlideDungeonRoom(roomId) ||
      isSavannahDungeonRoom(roomId) ||
      isForestDungeonRoom(roomId) ||
      isWorkbenchDungeonRoom(roomId) ||
      isFinalLairRoom(roomId)
    );
  }

  function getRoomData(roomId, state) {
    if (roomId === 'playground') {
      const hotspots = [
        {
          id: 'to_cave',
          name: 'Cave Entrance',
          x: 16, y: 148, w: 150, h: 196,
          walkX: 96, walkY: 365,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'to_house',
          name: 'Path to Your House',
          x: 846, y: 62, w: 114, h: 298,
          walkX: 895, walkY: 360,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'to_forest',
          name: 'Sign: To The Forest',
          x: 788, y: 244, w: 92, h: 58,
          walkX: 834, walkY: 344,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'to_shop',
          name: "Rocky's Shop",
          x: 616, y: 154, w: 170, h: 174,
          walkX: 700, walkY: 342,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'palm_left',
          name: state.flags.cut_palm_left ? 'Palm Tree Stump' : 'Left Palm Tree',
          x: 244, y: state.flags.cut_palm_left ? 270 : 62, w: 74, h: state.flags.cut_palm_left ? 44 : 240,
          walkX: 294, walkY: 345,
          defaultVerb: state.flags.cut_palm_left
            ? 'Look at'
            : !state.flags.hit_palm_left
              ? 'Hit'
              : (state.inventory.includes('sharp_iron') && !state.flags.gotWood && !state.flags.woodDropped)
                ? 'Use'
                : 'Look at'
        },
        {
          id: 'to_savannah',
          name: 'Trail to The Savannah',
          x: 184, y: 260, w: 80, h: 52,
          walkX: 224, walkY: 348,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'palm_slide',
          name: state.flags.cut_palm_slide ? 'Slide Palm Stump' : 'Slide Palm Tree',
          x: 320, y: state.flags.cut_palm_slide ? 268 : 10, w: 54, h: state.flags.cut_palm_slide ? 44 : 230,
          walkX: 344, walkY: 348,
          defaultVerb: state.flags.cut_palm_slide
            ? 'Look at'
            : !state.flags.hit_palm_slide
              ? 'Hit'
              : (state.inventory.includes('sharp_iron') && !state.flags.gotWood && !state.flags.woodDropped)
                ? 'Use'
                : 'Look at'
        },
        {
          id: 'palm_coconut',
          name: 'Coconut Palm Tree',
          x: 374, y: 84, w: 62, h: 122,
          walkX: 404, walkY: 348,
          defaultVerb: 'Look at'
        },
        {
          id: 'palm_sunny',
          name: state.flags.cut_palm_sunny ? 'Sunny Palm Stump' : 'Sunny Palm Tree',
          x: 438, y: state.flags.cut_palm_sunny ? 268 : 22, w: 108, h: state.flags.cut_palm_sunny ? 44 : 254,
          walkX: 472, walkY: 352,
          defaultVerb: state.flags.cut_palm_sunny
            ? 'Look at'
            : !state.flags.hit_palm_sunny
              ? 'Hit'
              : (state.inventory.includes('sharp_iron') && !state.flags.gotWood && !state.flags.woodDropped)
                ? 'Use'
                : 'Look at'
        },
        {
          id: 'slide',
          name: state.flags.slideDungeonOpen ? 'Slide Dungeon (Enter!)' : 'Playground Slide',
          x: 344, y: 204, w: 124, h: 122,
          walkX: 448, walkY: 356,
          defaultVerb: state.flags.slideDungeonOpen ? 'Walk to' : 'Look at',
          isExit: Boolean(state.flags.slideDungeonOpen)
        }
      ];

      if (state.flags.eggCracked) {
        hotspots.push({
          id: 'eggshells',
          name: 'Cracked Eggshells',
          x: 484, y: 306, w: 54, h: 32,
          walkX: 510, walkY: 352,
          defaultVerb: 'Look at'
        });
      }
      if (state.flags.hit_palm_left && !state.flags.got_sap_left) {
        hotspots.push({
          id: 'sap_left',
          name: 'Tree Sap Glob',
          x: 274, y: 308, w: 40, h: 36,
          walkX: 294, walkY: 352,
          defaultVerb: 'Pick up'
        });
      }
      if (state.flags.hit_palm_slide && !state.flags.got_sap_slide) {
        hotspots.push({
          id: 'sap_slide',
          name: 'Tree Sap Glob',
          x: 324, y: 306, w: 40, h: 36,
          walkX: 344, walkY: 352,
          defaultVerb: 'Pick up'
        });
      }
      if (state.flags.hit_palm_sunny && !state.flags.got_sap_sunny) {
        hotspots.push({
          id: 'sap_sunny',
          name: 'Tree Sap Glob',
          x: 454, y: 310, w: 40, h: 36,
          walkX: 474, walkY: 356,
          defaultVerb: 'Pick up'
        });
      }
      if (state.flags.woodDropped && !state.flags.gotWood) {
        const wx = state.woodDropX || 215;
        const wy = state.woodDropY || 332;
        hotspots.push({
          id: 'loose_wood',
          name: 'Palm Wood',
          x: wx - 22, y: wy - 20, w: 44, h: 40,
          walkX: wx, walkY: Math.max(336, wy + 12),
          defaultVerb: 'Pick up'
        });
      }

      return {
        id: 'playground',
        title: 'Palm Tree Playground',
        mood: 'playground',
        walkBounds: { minX: 58, maxX: 912, minY: 332, maxY: 404 },
        hotspots
      };
    }

    if (roomId === 'shop') {
      const hotspots = [
        {
          id: 'shop_exit',
          name: 'Exit to Playground',
          x: 16, y: 120, w: 94, h: 210,
          walkX: 98, walkY: 350,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'shopkeeper',
          name: 'Rocky the Shopkeeper',
          x: 425, y: 145, w: 110, h: 95,
          walkX: 480, walkY: 335,
          defaultVerb: state.inventory.includes('diamonds') ? 'Give' : 'Talk to'
        },
        {
          id: 'shop_snacks',
          name: 'Free Carrot Snacks',
          x: 632, y: 170, w: 56, h: 66,
          walkX: 658, walkY: 336,
          defaultVerb: 'Use'
        }
      ];
      if (!state.flags.gotTape) {
        hotspots.push({
          id: 'shop_tape',
          name: 'Roll of Duct Tape',
          x: 292, y: 172, w: 58, h: 58,
          walkX: 325, walkY: 334,
          defaultVerb: 'Pick up'
        });
      }
      if (!state.flags.gotShield) {
        hotspots.push({
          id: 'shop_shield',
          name: 'Knight Shield (For Diamonds)',
          x: 760, y: 158, w: 88, h: 132,
          walkX: 780, walkY: 340,
          defaultVerb: state.inventory.includes('diamonds') ? 'Use' : 'Look at'
        });
      }
      return {
        id: 'shop',
        title: "Rocky's Adventure Shop",
        mood: 'shop',
        walkBounds: { minX: 85, maxX: 850, minY: 322, maxY: 400 },
        hotspots
      };
    }

    if (roomId === 'house') {
      const wbReady = state.workbench.iron && state.workbench.coal && state.workbench.electronics && state.workbench.glue;
      const swbReady = state.swordBench.sharp_iron && state.swordBench.wood && state.swordBench.bat_goop && state.swordBench.tape;

      const hotspots = [
        {
          id: 'front_door',
          name: 'Front Door (Outside)',
          x: 44, y: 58, w: 98, h: 290,
          walkX: 108, walkY: 350,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'cloning_machine',
          name: 'Cloning Machine',
          x: 214, y: 34, w: 142, h: 276,
          walkX: 280, walkY: 332,
          defaultVerb: 'Look at'
        },
        {
          id: 'recipe_note',
          name: state.flags.finalLairOpen
            ? 'Final Evil Bunny Plan'
            : state.flags.workbenchDungeonOpen
              ? 'Workbench Dragon Plan'
              : state.flags.forestOpen
                ? 'Forest Boss Plan'
                : state.flags.savannahOpen
                  ? 'Savannah Boss Plan'
                  : state.flags.slideDungeonOpen
                    ? 'Slide Dungeon Plan'
                    : state.flags.evilBunnySpawned
                      ? 'Sword & Dungeon Plan'
                      : 'Potion Recipe Note',
          x: 358, y: 132, w: 48, h: 56,
          walkX: 382, walkY: 326,
          defaultVerb: 'Look at'
        },
        {
          id: 'workbench',
          name: 'Workbench',
          x: 564, y: 184, w: 206, h: 72,
          walkX: 645, walkY: 334,
          defaultVerb: (wbReady || swbReady) ? 'Push' : 'Look at'
        },
        {
          id: 'to_workbench_dungeon',
          name: state.flags.forestBossDefeated
            ? 'Workbench Dungeon (Shrink & Enter!)'
            : 'Sealed Workbench Hatch (Beat Forest Boss First!)',
          x: 616, y: 256, w: 108, h: 56,
          walkX: 668, walkY: 338,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'fridge',
          name: 'Fridge',
          x: 766, y: 138, w: 128, h: 178,
          walkX: 808, walkY: 336,
          defaultVerb: 'Open'
        }
      ];

      // Clone Bunny is in the house BEFORE turning evil, OR AFTER ALL 6 dungeons (including Final Evil Bunny Lair) are conquered!
      if (state.flags.bunnyCloned && (!state.flags.evilBunnySpawned || state.flags.evilBunnyDefeated)) {
        hotspots.push({
          id: 'clone_bunny',
          name: state.flags.evilBunnyDefeated ? 'Cured Clone Bunny' : 'Zappy Clone Bunny',
          x: Math.round(state.cloneBunny.x - 28),
          y: Math.round(state.cloneBunny.y - 52),
          w: 56,
          h: 58,
          walkX: Math.min(540, Math.max(240, state.cloneBunny.x + 48)),
          walkY: 356,
          defaultVerb: state.inventory.includes('potion') ? 'Give' : 'Talk to'
        });
      }

      return {
        id: 'house',
        title: 'Your House — Lab & Living Room',
        mood: 'house',
        walkBounds: { minX: 85, maxX: 865, minY: 318, maxY: 402 },
        hotspots
      };
    }

    if (roomId === 'cave_outer') {
      const hotspots = [
        {
          id: 'to_deep_cave',
          name: 'Deep Cave Tunnel',
          x: 30, y: 165, w: 122, h: 142,
          walkX: 98, walkY: 330,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'to_playground',
          name: 'Exit to Playground',
          x: 825, y: 166, w: 120, h: 145,
          walkX: 878, walkY: 334,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'coal_seam',
          name: 'Coal Deposit',
          x: 242, y: 214, w: 96, h: 80,
          walkX: 295, walkY: 332,
          defaultVerb: state.flags.coalKnocked ? 'Look at' : 'Hit'
        },
        {
          id: 'stalactite',
          name: 'Wobbly Stalactite',
          x: 478, y: 100, w: 46, h: 72,
          walkX: 500, walkY: 328,
          defaultVerb: 'Look at'
        },
        {
          id: 'litter_box',
          name: !state.flags.litterOpened
            ? 'Littered E-Waste Box'
            : (!state.flags.gotElectronics ? 'Littered Electronics (in Box)' : 'Empty Litter Box'),
          x: 622, y: 246, w: 92, h: 68,
          walkX: 668, walkY: 338,
          defaultVerb: !state.flags.litterOpened
            ? 'Open'
            : (!state.flags.gotElectronics ? 'Pick up' : 'Look at')
        }
      ];

      if (!state.flags.batDefeated) {
        hotspots.push({
          id: 'cave_bat',
          name: 'Grumpy Cave Bat',
          x: 316, y: 100, w: 72, h: 52,
          walkX: 354, walkY: 325,
          defaultVerb: state.inventory.includes('sharp_iron') ? 'Use' : 'Talk to'
        });
      } else if (!state.flags.gotBatGoop) {
        hotspots.push({
          id: 'loose_bat_goop',
          name: 'Sticky Bat Goop',
          x: 334, y: 294, w: 44, h: 44,
          walkX: 356, walkY: 340,
          defaultVerb: 'Pick up'
        });
      }

      if (state.flags.coalKnocked && !state.flags.gotCoal) {
        hotspots.push({
          id: 'loose_coal',
          name: 'Coal Chunk',
          x: 295, y: 296, w: 44, h: 42,
          walkX: 322, walkY: 344,
          defaultVerb: 'Pick up'
        });
      }

      return {
        id: 'cave_outer',
        title: 'Echo Cave — Entrance',
        mood: 'cave',
        walkBounds: { minX: 74, maxX: 895, minY: 316, maxY: 400 },
        hotspots
      };
    }

    if (roomId === 'cave_deep') {
      const cartX = state.minecartX !== undefined ? state.minecartX : 565;
      const hotspots = [
        {
          id: 'to_dungeon_1',
          name: state.flags.evilBunnySpawned ? 'Cave Dungeon Gate' : 'Sealed Stone Gate',
          x: 6, y: 158, w: 98, h: 144,
          walkX: 84, walkY: 342,
          defaultVerb: state.flags.evilBunnySpawned ? 'Walk to' : 'Look at',
          isExit: state.flags.evilBunnySpawned
        },
        {
          id: 'to_outer_cave',
          name: 'Back to Outer Cave',
          x: 820, y: 170, w: 118, h: 135,
          walkX: 874, walkY: 335,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'giant_crystals',
          name: 'Glowing Crystals',
          x: 130, y: 185, w: 80, h: 116,
          walkX: 185, walkY: 342,
          defaultVerb: 'Look at'
        },
        {
          id: 'diamond_rock',
          name: state.flags.diamondsMined ? 'Mined Rock Wall' : 'Sparkling Diamond Rock',
          x: 374, y: 214, w: 86, h: 78,
          walkX: 416, walkY: 336,
          defaultVerb: (state.inventory.includes('sword') && !state.flags.diamondsMined) ? 'Hit' : 'Look at'
        },
        {
          id: 'iron_vein',
          name: 'Iron Vein',
          x: 524, y: 218, w: 104, h: 78,
          walkX: 575, walkY: 342,
          defaultVerb: (state.flags.evilBunnySpawned && !state.flags.sharpIronMined) ? 'Hit' : 'Look at'
        },
        {
          id: 'minecart',
          name: 'Rusted Minecart',
          x: Math.round(cartX - 50), y: 244, w: 100, h: 68,
          walkX: Math.min(640, Math.round(cartX + 58)), walkY: 342,
          defaultVerb: state.flags.minecartPushed ? 'Look at' : 'Push'
        }
      ];

      if (state.flags.minecartPushed && !state.flags.gotIron) {
        hotspots.push({
          id: 'loose_iron',
          name: 'Iron Chunk',
          x: 552, y: 290, w: 44, h: 44,
          walkX: 576, walkY: 345,
          defaultVerb: 'Pick up'
        });
      }
      if (state.flags.sharpIronMined && !state.flags.gotSharpIron) {
        hotspots.push({
          id: 'loose_sharp_iron',
          name: 'Sharp Iron',
          x: 554, y: 294, w: 44, h: 44,
          walkX: 578, walkY: 348,
          defaultVerb: 'Pick up'
        });
      }
      if (state.flags.diamondsMined && !state.flags.gotDiamonds) {
        hotspots.push({
          id: 'loose_diamonds',
          name: 'Cave Diamonds',
          x: 398, y: 292, w: 44, h: 44,
          walkX: 420, walkY: 346,
          defaultVerb: 'Pick up'
        });
      }

      return {
        id: 'cave_deep',
        title: 'Echo Cave — Crystal Cavern',
        mood: 'cave',
        walkBounds: { minX: 70, maxX: 890, minY: 325, maxY: 400 },
        hotspots
      };
    }

    // DUNGEON ROOMS!
    if (roomId === 'dungeon_1') {
      return {
        id: 'dungeon_1',
        title: 'Cave Dungeon — Plant Hall',
        mood: 'dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 'd1_back',
            name: 'Back to Crystal Cavern',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'd1_next',
            name: state.dungeonCleared.dungeon_1 ? 'Door to Werewolf Den' : 'Locked Gate (Defeat Plants!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'dungeon_2') {
      return {
        id: 'dungeon_2',
        title: 'Cave Dungeon — Werewolf Den',
        mood: 'dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 'd2_back',
            name: 'Back to Plant Hall',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'd2_next',
            name: state.dungeonCleared.dungeon_2 ? 'Door to Spider Nest' : 'Locked Gate (Defeat Monsters!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'dungeon_spider') {
      const hotspots = [
        {
          id: 'ds_back',
          name: 'Back to Werewolf Den',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'ds_next',
          name: state.dungeonCleared.dungeon_spider ? 'Cave Monster Boss Lair' : 'Locked Gate (Defeat Mini Spiders!)',
          x: 18, y: 164, w: 102, h: 118,
          walkX: 72, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.bowPickup) {
        hotspots.push({
          id: 'bow_drop',
          name: 'Bow & Arrows',
          x: Math.round(state.bowPickup.x - 28),
          y: Math.round(state.bowPickup.y - 28),
          w: 56,
          h: 56,
          walkX: Math.round(state.bowPickup.x),
          walkY: Math.round(state.bowPickup.y),
          defaultVerb: 'Pick up'
        });
      }
      return {
        id: 'dungeon_spider',
        title: 'Cave Dungeon — Spider Nest',
        mood: 'dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots
      };
    }

    if (roomId === 'dungeon_3') {
      const hotspots = [
        {
          id: 'd3_back',
          name: 'Back to Spider Nest',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.bossDefeated && state.flags.slideDungeonOpen) {
        hotspots.push({
          id: 'd3_warp_playground',
          name: 'Warp to Playground (Slide Dungeon!)',
          x: 695, y: 172, w: 94, h: 112,
          walkX: 740, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'dungeon_3',
        title: 'Cave Dungeon — Big Cave Monster Lair',
        mood: 'dungeon',
        walkBounds: { minX: 65, maxX: 902, minY: 292, maxY: 402 },
        hotspots
      };
    }

    // ==================== SLIDE DUNGEON ROOMS! ====================
    if (roomId === 'slide_1') {
      return {
        id: 'slide_1',
        title: 'Slide Dungeon — Zombie Hall',
        mood: 'slide_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 's1_back',
            name: 'Exit to Palm Tree Playground',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 's1_next',
            name: state.dungeonCleared.slide_1 ? 'Door to Skeleton Crypt' : 'Locked Gate (Defeat Zombies!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'slide_2') {
      return {
        id: 'slide_2',
        title: 'Slide Dungeon — Skeleton Crypt',
        mood: 'slide_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 's2_back',
            name: 'Back to Zombie Hall',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 's2_next',
            name: state.dungeonCleared.slide_2 ? 'Door to Mini Slime Bosses' : 'Locked Gate (Defeat Skeletons!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'slide_3') {
      const hotspots = [
        {
          id: 's3_back',
          name: 'Back to Skeleton Crypt',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 's3_next',
          name: state.dungeonCleared.slide_3 ? 'Door to Slide Boss Lair' : 'Locked Gate (Defeat Mini Slimes!)',
          x: 18, y: 164, w: 102, h: 118,
          walkX: 72, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.dungeonCleared.slide_3) {
        hotspots.push({
          id: 'slide_chest',
          name: state.flags.openedSlideChest ? 'Open Treasure Chest' : 'Treasure Chest (Open for Dart!)',
          x: 424, y: 274, w: 72, h: 60,
          walkX: 460, walkY: 350,
          defaultVerb: state.flags.openedSlideChest ? 'Look at' : 'Open'
        });
      }
      return {
        id: 'slide_3',
        title: 'Slide Dungeon — Mini Slime Boss Arena',
        mood: 'slide_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots
      };
    }

    // slide_4 (SLIDE BOSS LAIR!)
    if (roomId === 'slide_4') {
      const slide4Hotspots = [
        {
          id: 's4_back',
          name: 'Back to Mini Slime Arena',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.slideBossDefeated && state.flags.savannahOpen) {
        slide4Hotspots.push({
          id: 's4_warp_savannah',
          name: 'Warp to The Savannah!',
          x: 695, y: 172, w: 94, h: 112,
          walkX: 740, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'slide_4',
        title: 'Slide Dungeon — The Slide Boss Lair',
        mood: 'slide_dungeon',
        walkBounds: { minX: 65, maxX: 902, minY: 292, maxY: 402 },
        hotspots: slide4Hotspots
      };
    }

    // ==================== ACT 6: THE SAVANNAH & SAVANNAH VILLAGE! ====================
    if (roomId === 'savannah') {
      return {
        id: 'savannah',
        title: 'Golden Savannah Plains',
        mood: 'savannah',
        walkBounds: { minX: 62, maxX: 908, minY: 330, maxY: 404 },
        hotspots: [
          {
            id: 'sav_to_playground',
            name: 'Back to Palm Tree Playground',
            x: 12, y: 245, w: 112, h: 115,
            walkX: 86, walkY: 365,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'sav_to_village',
            name: 'Path to Savannah Village',
            x: 826, y: 215, w: 124, h: 155,
            walkX: 882, walkY: 356,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'sav_waterhole',
            name: 'Savannah Watering Hole',
            x: 345, y: 248, w: 275, h: 66,
            walkX: 485, walkY: 344,
            defaultVerb: 'Look at'
          },
          {
            id: 'sav_acacia',
            name: 'Umbrella Acacia Tree',
            x: 8, y: 40, w: 174, h: 200,
            walkX: 140, walkY: 348,
            defaultVerb: 'Look at'
          }
        ]
      };
    }

    if (roomId === 'savannah_village') {
      const hotspots = [
        {
          id: 'vil_to_savannah',
          name: 'Back to Golden Savannah',
          x: 10, y: 255, w: 100, h: 112,
          walkX: 82, walkY: 360,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'village_elder',
          name: 'Savannah Village Elder',
          x: 314, y: 210, w: 66, h: 102,
          walkX: 342, walkY: 340,
          defaultVerb: 'Talk to'
        },
        {
          id: 'village_campfire',
          name: 'Crackling Campfire',
          x: 382, y: 234, w: 58, h: 50,
          walkX: 412, walkY: 350,
          defaultVerb: 'Look at'
        },
        {
          id: 'village_bed',
          name: state.flags.savannahSecretOpen ? 'Savannah Village Bed (Rest)' : 'Savannah Village Bed (Sleep!)',
          x: 718, y: 200, w: 204, h: 92,
          walkX: 745, walkY: 344,
          defaultVerb: 'Use'
        },
        {
          id: 'to_evil_bunny_lair',
          name: state.flags.dragonBossDefeated
            ? 'Secret Opening Below Bed — Evil Bunny\'s Lair!'
            : 'Locked Secret Hatch Below Bed (Beat Workbench Dragon First!)',
          x: 736, y: 292, w: 168, h: 66,
          walkX: 816, walkY: 364,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.savannahSecretOpen) {
        hotspots.push({
          id: 'to_savannah_dungeon',
          name: state.flags.slideBossDefeated
            ? 'Secret Savannah Dungeon Opening!'
            : 'Sealed Savannah Dungeon (Beat Slide Boss First!)',
          x: 612, y: 294, w: 108, h: 66,
          walkX: 665, walkY: 362,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'savannah_village',
        title: 'Savannah Village',
        mood: 'savannah',
        walkBounds: { minX: 66, maxX: 896, minY: 326, maxY: 402 },
        hotspots
      };
    }

    // ==================== SAVANNAH DUNGEON ROOMS! ====================
    if (roomId === 'savannah_1') {
      return {
        id: 'savannah_1',
        title: 'Savannah Dungeon — Hyena Hall',
        mood: 'savannah_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 'sav1_back',
            name: 'Climb Up to Savannah Village',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'sav1_next',
            name: state.dungeonCleared.savannah_1 ? 'Door to Scorpion Vault' : 'Locked Gate (Defeat Hyenas!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'savannah_2') {
      return {
        id: 'savannah_2',
        title: 'Savannah Dungeon — Scorpion Vault',
        mood: 'savannah_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 'sav2_back',
            name: 'Back to Hyena Hall',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'sav2_next',
            name: state.dungeonCleared.savannah_2 ? 'Door to Arctic Fox Chamber' : 'Locked Gate (Defeat Scorpions!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    if (roomId === 'savannah_fox') {
      const hotspots = [
        {
          id: 'savf_back',
          name: 'Back to Scorpion Vault',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'savf_next',
          name: state.dungeonCleared.savannah_fox ? 'Door to Savannah Boss Sanctum' : 'Locked Gate (Defeat Arctic Foxes!)',
          x: 18, y: 164, w: 102, h: 118,
          walkX: 72, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.reflectShieldPickup && !state.reflectShieldPickup.falling) {
        hotspots.push({
          id: 'reflect_shield_drop',
          name: 'Reflect Shield',
          x: Math.round(state.reflectShieldPickup.x - 30),
          y: Math.round(state.reflectShieldPickup.y - 30),
          w: 60,
          h: 60,
          walkX: Math.round(state.reflectShieldPickup.x),
          walkY: Math.round(state.reflectShieldPickup.y),
          defaultVerb: 'Pick up'
        });
      }
      return {
        id: 'savannah_fox',
        title: 'Savannah Dungeon — Arctic Fox Chamber',
        mood: 'savannah_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots
      };
    }

    // savannah_3 (SAVANNAH BOSS SANCTUM!)
    if (roomId === 'savannah_3') {
      const sav3Hotspots = [
        {
          id: 'sav3_back',
          name: 'Back to Arctic Fox Chamber',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.savannahBossDefeated && state.flags.forestOpen) {
        sav3Hotspots.push({
          id: 'sav3_warp_forest',
          name: 'Warp to The Forest!',
          x: 695, y: 172, w: 94, h: 112,
          walkX: 740, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'savannah_3',
        title: 'Savannah Dungeon — The Savannah Boss Sanctum',
        mood: 'savannah_dungeon',
        walkBounds: { minX: 65, maxX: 902, minY: 292, maxY: 402 },
        hotspots: sav3Hotspots
      };
    }

    // ==================== ACT 7: THE FOREST & SECRET FOREST DUNGEON! ====================
    if (roomId === 'forest') {
      const hotspots = [
        {
          id: 'for_to_playground',
          name: 'Back to Palm Tree Playground',
          x: 12, y: 245, w: 112, h: 118,
          walkX: 86, walkY: 365,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (!state.flags.forestSecretOpen) {
        hotspots.push({
          id: 'forest_tree_base',
          name: 'Bottom of Giant Forest Tree (Chop!)',
          x: 584, y: 220, w: 226, h: 114,
          walkX: 675, walkY: 348,
          defaultVerb: 'Hit'
        });
      } else {
        hotspots.push({
          id: 'to_forest_dungeon',
          name: 'Secret Forest Dungeon (Enter!)',
          x: 616, y: 220, w: 186, h: 112,
          walkX: 688, walkY: 352,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'forest',
        title: 'Deep Emerald Forest',
        mood: 'forest',
        walkBounds: { minX: 62, maxX: 906, minY: 328, maxY: 404 },
        hotspots
      };
    }

    if (roomId === 'forest_1') {
      return {
        id: 'forest_1',
        title: 'Forest Dungeon — Apple Tree Cavern',
        mood: 'forest_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 292, maxY: 402 },
        hotspots: [
          {
            id: 'for1_back',
            name: 'Exit to Deep Emerald Forest',
            x: 844, y: 164, w: 102, h: 118,
            walkX: 888, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          },
          {
            id: 'for1_next',
            name: state.dungeonCleared.forest_1 ? 'Door to Rolling Forest Boss' : 'Locked Gate (Defeat Apple Tree!)',
            x: 18, y: 164, w: 102, h: 118,
            walkX: 72, walkY: 336,
            defaultVerb: 'Walk to',
            isExit: true
          }
        ]
      };
    }

    // forest_2 (ROLLING POISON FOREST BOSS LAIR!)
    if (roomId === 'forest_2') {
      const for2Hotspots = [
        {
          id: 'for2_back',
          name: 'Back to Apple Tree Cavern',
          x: 844, y: 164, w: 102, h: 118,
          walkX: 888, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.forestBossDefeated && state.flags.workbenchDungeonOpen) {
        for2Hotspots.push({
          id: 'for2_warp_house',
          name: 'Warp to House Workbench!',
          x: 694, y: 174, w: 94, h: 112,
          walkX: 740, walkY: 336,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'forest_2',
        title: 'Forest Dungeon — Rolling Forest Boss Lair',
        mood: 'forest_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 290, maxY: 404 },
        hotspots: for2Hotspots
      };
    }

    // ==================== ACT 8: INSIDE-THE-WORKBENCH DUNGEON (BED BUGS & FLYING DRAGON!) ====================
    if (roomId === 'wb_1') {
      const wb1Hotspots = [
        {
          id: 'wb1_back',
          name: 'Exit to Your House',
          x: 842, y: 170, w: 102, h: 176,
          walkX: 888, walkY: 344,
          defaultVerb: 'Walk to',
          isExit: true
        },
        {
          id: 'wb1_next',
          name: state.dungeonCleared.wb_1 ? 'Door to Flying Dragon Boss Lair' : 'Locked Gate (Defeat Bed Bugs!)',
          x: 52, y: 170, w: 96, h: 176,
          walkX: 98, walkY: 344,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.waterGunPickup) {
        wb1Hotspots.push({
          id: 'water_gun_drop',
          name: 'Water Gun',
          x: Math.round(state.waterGunPickup.x - 30),
          y: Math.round(state.waterGunPickup.y - 30),
          w: 60,
          h: 60,
          walkX: Math.round(state.waterGunPickup.x),
          walkY: Math.round(state.waterGunPickup.y),
          defaultVerb: 'Pick up'
        });
      }
      return {
        id: 'wb_1',
        title: 'Inside the Workbench — Bed Bug Crawlspace',
        mood: 'workbench_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 294, maxY: 404 },
        hotspots: wb1Hotspots
      };
    }

    // wb_2 (FLYING DRAGON BOSS LAIR!)
    if (roomId === 'wb_2') {
      const wb2Hotspots = [
        {
          id: 'wb2_back',
          name: 'Back to Bed Bug Crawlspace',
          x: 842, y: 170, w: 102, h: 176,
          walkX: 888, walkY: 344,
          defaultVerb: 'Walk to',
          isExit: true
        }
      ];
      if (state.flags.dragonBossDefeated && state.flags.finalLairOpen) {
        wb2Hotspots.push({
          id: 'wb2_warp_village',
          name: 'Warp to Savannah Village Bed!',
          x: 694, y: 174, w: 96, h: 112,
          walkX: 742, walkY: 342,
          defaultVerb: 'Walk to',
          isExit: true
        });
      }
      return {
        id: 'wb_2',
        title: 'Inside the Workbench — Flying Dragon Boss Lair',
        mood: 'workbench_dungeon',
        walkBounds: { minX: 58, maxX: 902, minY: 294, maxY: 404 },
        hotspots: wb2Hotspots
      };
    }

    // ==================== ACT 9: FINAL SECRET DUNGEON BELOW THE SAVANNAH VILLAGE BED (3-PLATFORM KILLER BUNNY BOSS!) ====================
    const lairHotspots = [
      {
        id: 'lair_back',
        name: 'Climb Up to Savannah Village',
        x: 822, y: 364, w: 118, h: 42,
        walkX: 526, walkY: 348,
        defaultVerb: 'Walk to',
        isExit: true
      }
    ];
    if (state.flags.evilBunnyDefeated) {
      lairHotspots.push({
        id: 'clone_bunny',
        name: 'Cured Clone Bunny',
        x: Math.round(state.cloneBunny.x - 28),
        y: Math.round(state.cloneBunny.y - 52),
        w: 56,
        h: 58,
        walkX: Math.min(560, Math.max(380, state.cloneBunny.x + 48)),
        walkY: 230,
        defaultVerb: 'Talk to'
      });
    }
    return {
      id: 'evil_bunny_lair',
      title: 'Below the Village Bed — Killer Bunny\'s 3-Platform Lair',
      mood: 'final_boss',
      walkBounds: { minX: 214, maxX: 746, minY: 158, maxY: 356 },
      hotspots: lairHotspots
    };
  }

  // Contextual LucasArts-style hint generator covering ALL 4 ACTS!
  function getHint(state) {
    if (!state.flags.bunnyCloned) {
      return 'Walk right from Palm Tree Playground to Your House — your new bunny will hop right behind you!';
    }
    // ACT 1: Bunny Potion
    if (!state.flags.evilBunnySpawned) {
      if (state.inventory.includes('potion')) {
        return 'Head back to Your House and GIVE (or USE) the Bunny Potion on the Zappy Clone Bunny!';
      }
      const wb = state.workbench;
      const hasGlue = state.inventory.includes('glue') || wb.glue;
      const hasIron = state.inventory.includes('iron') || wb.iron;
      const hasCoal = state.inventory.includes('coal') || wb.coal;
      const hasElec = state.inventory.includes('electronics') || wb.electronics;
      if (!hasGlue) return 'In Palm Tree Playground, HIT the 3 palm trees oozing golden amber sap (avoid the Coconut Palm!), then PICK UP the 3 sap globs to make Tree-Sap Glue.';
      if (!hasElec) return 'In Echo Cave, OPEN the littered E-Waste Box near the "No Littering" sign and PICK UP the Littered Electronics!';
      if (!hasCoal) return 'In Echo Cave, HIT the dark Coal Deposit on the left rock wall, then PICK UP the Coal!';
      if (!hasIron) return 'In the Deep Cave (left archway), PUSH the Rusted Minecart to knock loose Iron, then PICK UP the Iron!';
      if (!(wb.iron && wb.coal && wb.electronics && wb.glue)) return 'At Your House, USE Iron, Coal, Littered Electronics, and Tree-Sap Glue on the Workbench, then PUSH them together!';
      return 'Use PUSH on your Workbench to squish everything together into the Bunny Potion!';
    }

    // ACT 2: Craft Iron Sword
    if (!state.flags.swordCrafted) {
      const swb = state.swordBench;
      const hasSharp = state.inventory.includes('sharp_iron') || swb.sharp_iron;
      const hasWood = state.inventory.includes('wood') || swb.wood;
      const hasGoop = state.inventory.includes('bat_goop') || swb.bat_goop;
      const hasTape = state.inventory.includes('tape') || swb.tape;

      if (!hasSharp) return 'Go back to the Deep Cave (Crystal Cavern) and HIT the Iron Vein again to mine Sharp Iron shards!';
      if (!hasWood) return 'Back in Palm Tree Playground, USE your Sharp Iron on a Palm Tree to chop it down for Palm Wood, then PICK UP the Wood!';
      if (!hasGoop) return 'Go into Echo Cave and USE your Sharp Iron to spear the Grumpy Cave Bat! Then PICK UP the sticky Bat Goop it drops!';
      if (!hasTape) return "Visit Rocky's Shop (the striped stall in Palm Tree Playground) and PICK UP the Roll of Duct Tape from the counter!";
      return 'Head to Your House! USE Sharp Iron, Palm Wood, Bat Goop, and Duct Tape on the Workbench, then PUSH them together to craft your Iron Sword!';
    }

    // ACT 3: Mine Diamonds & Buy Shield
    if (!state.flags.gotShield) {
      if (!state.inventory.includes('diamonds')) {
        return 'Go to the Deep Cave (Crystal Cavern) and USE your Iron Sword on the Sparkling Diamond Rock to mine Cave Diamonds, then PICK UP the Diamonds!';
      }
      return "Head to Rocky's Shop in Palm Tree Playground and GIVE your Cave Diamonds to Rocky the Shopkeeper to buy the Knight Shield!";
    }

    // ACT 4: Cave Dungeon Combat!
    if (!state.flags.bossDefeated) {
      if (!isDungeonRoom(state.room)) {
        return 'You have your Iron Sword and Knight Shield! Enter the Cave Dungeon Gate on the far left of the Deep Cave (Crystal Cavern)!';
      }
      if (state.room === 'dungeon_spider') {
        return 'Defeat all 4 Mini Spiders in the Spider Nest and pick up the Bow & Arrows they drop!';
      }
      if (state.room === 'dungeon_3') {
        return 'DODGE the Big Cave Monster\'s attacks (they smash right through your Shield!) — press E or click 🏹 SHOOT to freeze him in fear with an Arrow, then strike him 2 times with your Sword before he unfreezes!';
      }
      return 'In the Dungeon: Click enemies (or press Space/F) to SLASH with your Sword! Hold Right-Click or Shift/B to BLOCK! Clear Plants, Werewolves, and the Spider Nest (for Bow & Arrows) to beat the Big Cave Monster!';
    }

    // ACT 5: Slide Dungeon!
    if (!state.flags.slideBossDefeated) {
      if (!isSlideDungeonRoom(state.room)) {
        return 'Head back to Palm Tree Playground (you can use the Warp Portal in the Cave Monster Lair!) and enter the glowing Playground Slide Dungeon!';
      }
      if (state.room === 'slide_1') {
        return 'Defeat all 3 Zombies! Remember the Evil Bunny\'s curse: you must HOLD DOWN the Shield button (Right-Click / Shift / 🛡 HOLD BLOCK) to block—if you let go, your shield snaps behind your back!';
      }
      if (state.room === 'slide_2') {
        return 'Defeat all 3 Skeletons! HOLD DOWN your Shield button to block their thrown spinning bones!';
      }
      if (state.room === 'slide_3') {
        return state.dungeonCleared.slide_3
          ? 'OPEN the golden Treasure Chest in the center to get the Slide Darts, then enter the Slide Boss Lair on the left!'
          : 'Defeat all 3 crowned Mini Slime Bosses to unlock the Treasure Chest!';
      }
      return 'In the Slide Boss Lair: HOLD DOWN your Shield button to block attacks (if you let go, it goes behind you!), press R (or click 🎯 DART) to hit the Slide Boss with a Dart, then strike him with your Iron Sword!';
    }

    // ACT 6: The Savannah, Savannah Village Bed Secret & Savannah Dungeon!
    if (!state.flags.savannahBossDefeated) {
      if (state.room === 'savannah_village') {
        if (!state.flags.savannahSecretOpen) {
          return 'Try sleeping in the cozy Savannah Village Bed (USE the Bed)! Legend says sleeping in it triggers a secret dungeon opening!';
        }
        return 'The secret opening is wide open on the right side of the village! Walk into the Secret Savannah Dungeon!';
      }
      if (state.room === 'savannah') {
        return 'Walk right along the safari trail into the Savannah Village and look for the bed to sleep in!';
      }
      if (state.room === 'savannah_1') {
        return 'Defeat all 3 prowling Savannah Hyenas! Remember to HOLD DOWN your Shield button to block!';
      }
      if (state.room === 'savannah_2') {
        return 'Defeat all 3 Giant Scorpions! HOLD DOWN your Shield button to block their green venom darts!';
      }
      if (state.room === 'savannah_fox') {
        return state.dungeonCleared.savannah_fox
          ? 'Pick up the gleaming Reflect Shield that fell from the ceiling, then head left to the Savannah Boss Sanctum!'
          : 'Defeat the 3 attacking Arctic Foxes to make the Reflect Shield fall from the ceiling!';
      }
      if (state.room === 'savannah_3') {
        return 'In the Savannah Boss Sanctum: HOLD DOWN your Reflect Shield to bounce his SLIMEBALL attacks right back at him! When he FREEZES solid, rush in and strike him with your Sword — repeat until he\'s defeated!';
      }
      return 'Head to THE SAVANNAH! Use the glowing golden Warp Portal in the Slide Boss Lair or the golden Savannah Trail in Palm Tree Playground, visit Savannah Village, and SLEEP in the bed!';
    }

    // ACT 7: The Forest, Chop Bottom of Tree, Apple Tree & Rolling Poison Forest Boss!
    if (!state.flags.forestBossDefeated) {
      if (state.room === 'forest') {
        return !state.flags.forestSecretOpen
          ? 'HIT or USE your Iron Sword on the BOTTOM of the Giant Forest Tree to chop it open and reveal the Secret Forest Dungeon!'
          : 'Walk right into the chopped hollow base of the Giant Forest Tree to enter the Secret Forest Dungeon!';
      }
      if (state.room === 'forest_1') {
        return 'Dodge the flying red Apples (your Shield does NOT block apples!) and stab the Giant Apple Tree a bunch with your Iron Sword! Defeating it automatically puts the Boomerang in your inventory!';
      }
      if (state.room === 'forest_2') {
        return 'Dodge into the CORNERS to stay out of the middle poison pool and the Rolling Boss\'s path! Throw your BOOMERANG (press T or click 🪃 BOOMERANG) to stop him rolling — he\'ll climb to the ceiling and spit Mini Bosses. Clear 5 waves to win!';
      }
      return 'Follow the green "TO THE FOREST" sign in Palm Tree Playground (or the emerald Warp Portal in the Savannah Boss Sanctum) and chop down the bottom of the Giant Forest Tree!';
    }

    // ACT 8: Inside-the-Workbench Dungeon (Bed Bugs -> Water Gun -> Flying Dragon Boss!)
    if (!state.flags.dragonBossDefeated) {
      if (state.room === 'wb_1') {
        return state.dungeonCleared.wb_1
          ? 'Grab the WATER GUN dropped by the Bed Bugs, then head left into the Flying Dragon Boss Lair!'
          : 'Watch out — these Bed Bugs are SO SHORT they scurry right through your Shield! Dodge and slash them with your Sword to get the Water Gun!';
      }
      if (state.room === 'wb_2') {
        return 'The Dragon flies in a circle and swoops into the middle! Squirt him with the WATER GUN (press G or click 🔫 WATER GUN) to FREEZE him, then hit him ONCE with a DART (R) before he defreezes! Repeat until he falls!';
      }
      return 'Head home to Your House and enter the glowing miniature WORKBENCH DUNGEON hatch right underneath your Workbench!';
    }

    // ACT 9: Final Secret Lair Below the Savannah Village Bed (3-Platform Fire-Breathing Killer Bunny!)
    if (!state.flags.evilBunnyDefeated) {
      if (state.room === 'evil_bunny_lair') {
        return 'Watch out for his FIRE BREATH when he turns the right corner in front of the second pad! Wait until he runs to the OTHER SIDE, run into the MIDDLE of the big platform, SLASH him with your Sword, and GET OUT OF THE WAY when he notices you! Do that 10 TIMES to win!';
      }
      return 'Head to Savannah Village (use the crimson Warp Portal in the Dragon Boss Lair!) and enter the glowing secret hatch BELOW THE BED to fight the Killer Bunny himself!';
    }

    return 'You conquered ALL SIX dungeons — Cave, Slide, Savannah, Forest, Workbench, AND the Final Secret Lair Below the Bed — and cured the Evil Bunny! Keep exploring or click Restart.';
  }

  // Main Interaction Dispatcher
  function handleInteraction(engine, verb, target, itemId) {
    const state = engine.state;
    const say = (speaker, text, cb) => engine.queueSpeech(speaker, text, cb);
    const hasWbAll = () =>
      state.workbench.iron && state.workbench.coal && state.workbench.electronics && state.workbench.glue;
    const hasSwbAll = () =>
      state.swordBench.sharp_iron && state.swordBench.wood && state.swordBench.bat_goop && state.swordBench.tape;

    // 1. Companion Bunny
    if (target.id === 'companion_bunny') {
      if (verb === 'Look at') {
        say('player', 'My loyal little slide-bunny! Thank goodness THIS one didn\'t drink that potion.');
      } else if (verb === 'Talk to') {
        BunnyAudio.play('mama');
        engine.spawnParticles(state.bunny.x, state.bunny.y - 44, 'heart', 4);
        say('bunny', 'Mama!!');
        if (!state.flags.bunnyCloned) {
          say('player', 'Come on little buddy, let\'s walk over to my house on the right.');
        } else if (!state.flags.evilBunnySpawned) {
          say('player', 'Don\'t worry, we\'ll make that potion and calm your zappy twin down!');
        } else if (!state.flags.bossDefeated) {
          say('player', 'Stay close, buddy! We\'ll forge a sword, grab a shield, beat the cave monster, and save your evil twin!');
        } else if (!state.flags.slideBossDefeated) {
          say('player', 'Hang tight, buddy! We\'ll brave the Slide Dungeon, beat the Slide Boss, and track down your evil twin!');
        } else if (!state.flags.savannahBossDefeated) {
          say('player', 'Off to the Savannah! Let\'s find the village bed, unlock the secret dungeon, and defeat the Savannah Boss!');
        } else if (!state.flags.forestBossDefeated) {
          say('player', 'Off to the Forest! Follow the "TO THE FOREST" sign, chop the bottom of the giant tree, grab the Boomerang, and beat the Rolling Forest Boss!');
        } else if (!state.flags.dragonBossDefeated) {
          say('player', 'Next up: the secret dungeon inside our own WORKBENCH!! Watch out for short Bed Bugs and the Flying Dragon!');
        } else if (!state.flags.evilBunnyDefeated) {
          say('player', 'This is it, buddy — the final secret lair BELOW THE BED in Savannah Village! Time to beat the Evil Bunny himself!');
        } else {
          say('player', 'We did it!! Best grownup-and-bunny adventure team ever!');
        }
      } else if (verb === 'Hit') {
        say('player', 'Whoa, NO way! I would never hit my adorable slide-bunny!');
      } else if (verb === 'Give' && itemId === 'potion') {
        say('player', 'This bunny is already chill — I need to give the Bunny Potion to the Zappy Clone Bunny at home!');
      } else {
        say('bunny', 'Mama!');
      }
      return;
    }

    // 2. Exits / Room Transitions
    if (target.isExit) {
      if (verb === 'Look at') {
        const descs = {
          to_cave: 'A dark, echoey cave entrance carved into the hillside.',
          to_shop: "Rocky's Adventure Shop! Red-and-white awning, great deals on duct tape and shields.",
          shop_exit: 'The door back out to sunny Palm Tree Playground.',
          to_house: 'The path to my house and homemade cloning lab.',
          front_door: 'My front door, leading back out to Palm Tree Playground.',
          to_deep_cave: 'A glowing rocky archway leading deeper into the crystal cavern.',
          to_playground: 'Sweet sunlight! The exit back to Palm Tree Playground.',
          to_outer_cave: 'The tunnel heading back toward the cave entrance.',
          to_dungeon_1: 'The spooky Cave Dungeon blasted open by the Evil Bunny! I can hear growling werewolves and snapping plants inside!',
          d1_back: 'Way back to the Crystal Cavern.',
          d1_next: state.dungeonCleared.dungeon_1 ? 'The iron gate is raised! Leads deeper into the Werewolf Den.' : 'Locked shut! I have to defeat the attacking plants first!',
          d2_back: 'Way back to the Plant Hall.',
          d2_next: state.dungeonCleared.dungeon_2 ? 'Open gate leading into the spooky Spider Nest!' : 'Locked! Defeat the werewolves and plant first!',
          ds_back: 'Way back to the Werewolf Den.',
          ds_next: state.dungeonCleared.dungeon_spider ? 'Open gate leading straight to the Big Cave Monster Lair!' : 'Locked! Defeat all the Mini Spiders first!',
          d3_back: 'Retreat back to the Spider Nest.',
          d3_warp_playground: 'A glowing cyan shortcut warp straight back to Palm Tree Playground!',
          slide: 'The Playground Slide is glowing with a portal to the Evil Bunny\'s new SLIDE DUNGEON!',
          s1_back: 'Climb back out to Palm Tree Playground.',
          s1_next: state.dungeonCleared.slide_1 ? 'Open gate leading to the Skeleton Crypt!' : 'Locked! Defeat all the Zombies first!',
          s2_back: 'Back to the Zombie Hall.',
          s2_next: state.dungeonCleared.slide_2 ? 'Open gate leading to the Mini Slime Boss Arena!' : 'Locked! Defeat all the Skeletons first!',
          s3_back: 'Back to the Skeleton Crypt.',
          s3_next: state.dungeonCleared.slide_3 ? 'Open gate leading to THE SLIDE BOSS LAIR!' : 'Locked! Defeat all the Mini Slime Bosses first!',
          s4_back: 'Retreat back to the Mini Slime Arena.',
          s4_warp_savannah: 'A glowing golden shortcut portal straight to the sunlit African Savannah!',
          to_savannah: 'A golden sunlit trail leading straight to the African Savannah!',
          sav_to_playground: 'The trail leading back to Palm Tree Playground.',
          sav_to_village: 'A warm terracotta footpath leading into Savannah Village!',
          vil_to_savannah: 'Path back out to the Golden Savannah Plains.',
          to_savannah_dungeon: 'The secret stone stairway triggered by sleeping in the village bed! Glowing torchlight pours up from the Savannah Dungeon below!',
          sav1_back: 'Climb the stone stairs back up to Savannah Village.',
          sav1_next: state.dungeonCleared.savannah_1 ? 'Open sandstone gate leading to the Scorpion Vault!' : 'Locked! Defeat all 3 Savannah Hyenas first!',
          sav2_back: 'Back to Hyena Hall.',
          sav2_next: state.dungeonCleared.savannah_2 ? 'Open frosty gate leading to the Arctic Fox Chamber!' : 'Locked! Defeat all 3 Giant Scorpions first!',
          savf_back: 'Back to the Scorpion Vault.',
          savf_next: state.dungeonCleared.savannah_fox ? 'Open golden gate leading to THE SAVANNAH BOSS SANCTUM!' : 'Locked! Defeat all 3 Arctic Foxes first!',
          sav3_back: 'Retreat back to the Arctic Fox Chamber.',
          sav3_warp_forest: 'A glowing emerald Warp Portal straight to the Deep Emerald Forest!',
          to_forest: 'A green woodland signpost pointing "TO THE FOREST"!',
          for_to_playground: 'The mossy path leading back to Palm Tree Playground.',
          to_forest_dungeon: 'The chopped-open hollow base of the Giant Forest Tree leading straight into the Secret Forest Dungeon!',
          for1_back: 'Climb back out into the Deep Emerald Forest.',
          for1_next: state.dungeonCleared.forest_1 ? 'Open mossy gate leading to the ROLLING FOREST BOSS LAIR!' : 'Locked! Defeat the Apple-Launching Tree first!',
          for2_back: 'Retreat back to the Apple Tree Cavern.'
        };
        say('player', descs[target.id] || 'Looks like a way through.');
        return;
      }

      if (verb === 'Walk to' || verb === 'Open' || verb === 'Use') {
        if (target.id === 'to_dungeon_1') {
          if (!state.inventory.includes('sword') || !state.inventory.includes('shield')) {
            say('player', 'Whoa, I hear snarling werewolves and snapping monster plants in there! I MUST have both my Iron Sword and Knight Shield before entering the Cave Dungeon!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('dungeon_1', 835, 345);
          return;
        }
        if (target.id === 'd1_next') {
          if (!state.dungeonCleared.dungeon_1) {
            say('player', 'The gate is locked until I defeat all the attacking plants in this room!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('dungeon_2', 835, 345);
          return;
        }
        if (target.id === 'd2_next') {
          if (!state.dungeonCleared.dungeon_2) {
            say('player', 'The gate won\'t budge until I defeat every werewolf and plant in here!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('dungeon_spider', 835, 345);
          return;
        }
        if (target.id === 'ds_next') {
          if (!state.dungeonCleared.dungeon_spider) {
            say('player', 'The boss gate is locked until I defeat all the Mini Spiders!');
            return;
          }
          if (!state.inventory.includes('bow')) {
            say('player', 'Hold on! I should pick up the Bow & Arrows dropped by the Mini Spiders before facing the Big Cave Monster!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('dungeon_3', 835, 345);
          return;
        }
        if (target.id === 's1_next') {
          if (!state.dungeonCleared.slide_1) {
            say('player', 'The gate is locked until I defeat all the Zombies!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('slide_2', 835, 345);
          return;
        }
        if (target.id === 's2_next') {
          if (!state.dungeonCleared.slide_2) {
            say('player', 'The gate won\'t budge until I defeat all the Skeletons!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('slide_3', 835, 345);
          return;
        }
        if (target.id === 's3_next') {
          if (!state.dungeonCleared.slide_3) {
            say('player', 'Locked until I defeat all 3 Mini Slime Bosses!');
            return;
          }
          if (!state.inventory.includes('dart')) {
            say('player', 'Wait! I should OPEN the Treasure Chest first to get the Slide Darts for the Slide Boss!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('slide_4', 835, 345);
          return;
        }
        if (target.id === 'slide') {
          if (!state.flags.bossDefeated) {
            say('player', 'The Slide Dungeon isn\'t open yet! I have to beat the Cave Dungeon Boss first before entering this dungeon!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('slide_1', 835, 345);
          return;
        }
        if (target.id === 'to_savannah_dungeon') {
          if (!state.flags.slideBossDefeated) {
            say('player', 'The Secret Savannah Dungeon is sealed! I have to beat the Slide Dungeon Boss first before entering this dungeon!');
            return;
          }
          if (!state.inventory.includes('sword') || !state.inventory.includes('shield')) {
            say('player', 'Whoa, I hear prowling hyenas and giant scorpions down there! I need my Iron Sword and Knight Shield before entering the Savannah Dungeon!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('savannah_1', 835, 345);
          return;
        }
        if (target.id === 'sav1_next') {
          if (!state.dungeonCleared.savannah_1) {
            say('player', 'Locked until I defeat all 3 Savannah Hyenas!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('savannah_2', 835, 345);
          return;
        }
        if (target.id === 'sav2_next') {
          if (!state.dungeonCleared.savannah_2) {
            say('player', 'The gate won\'t open until I defeat all 3 Giant Scorpions!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('savannah_fox', 835, 345);
          return;
        }
        if (target.id === 'savf_next') {
          if (!state.dungeonCleared.savannah_fox) {
            say('player', 'The boss gate is locked until I defeat all 3 Arctic Foxes!');
            return;
          }
          if (!state.inventory.includes('reflect_shield')) {
            say('player', 'Hold on! Grab the REFLECT SHIELD that fell from the ceiling before facing the Savannah Boss!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('savannah_3', 835, 345);
          return;
        }
        if (target.id === 'to_forest_dungeon') {
          if (!state.flags.savannahBossDefeated) {
            say('player', 'The Secret Forest Dungeon is sealed! I have to beat the Savannah Dungeon Boss first before entering this dungeon!');
            return;
          }
          if (!state.inventory.includes('sword')) {
            say('player', 'Whoa, I hear a monster tree launching apples inside! I need my Iron Sword before entering the Forest Dungeon!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('forest_1', 835, 345);
          return;
        }
        if (target.id === 'for1_next') {
          if (!state.dungeonCleared.forest_1) {
            say('player', 'The boss gate is locked until I defeat the Giant Apple-Launching Tree!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('forest_2', 845, 392);
          return;
        }
        if (target.id === 'to_workbench_dungeon') {
          if (!state.flags.forestBossDefeated) {
            say('player', 'The Workbench Dungeon hatch is magically sealed! I have to beat the Secret Forest Dungeon Boss first before I can shrink inside!');
            return;
          }
          if (!state.inventory.includes('sword')) {
            say('player', 'Whoa, there\'s a tiny secret dungeon underneath my Workbench — I hear Bed Bugs scurrying inside! Let\'s craft my Iron Sword before shrinking in there!');
            return;
          }
          BunnyAudio.play('secret');
          engine.enterRoom('wb_1', 835, 345);
          return;
        }
        if (target.id === 'to_evil_bunny_lair') {
          if (!state.flags.dragonBossDefeated) {
            say('player', 'The secret hatch below the bed is sealed shut with Evil Bunny magic! I have to beat the Inside-the-Workbench Dragon Boss first!');
            return;
          }
          BunnyAudio.play('evil');
          engine.enterRoom('evil_bunny_lair', 480, 348);
          return;
        }
        if (target.id === 'wb1_next') {
          if (!state.dungeonCleared.wb_1) {
            say('player', 'The Dragon Lair archway is locked until I defeat all the Bed Bugs!');
            return;
          }
          if (!state.inventory.includes('water_gun')) {
            say('player', 'Wait! Grab the WATER GUN the Bed Bugs dropped before entering the Dragon Boss Lair!');
            return;
          }
          if (!state.inventory.includes('dart')) {
            say('player', 'Hold on! I\'ll need my SLIDE DARTS (from the Slide Dungeon Treasure Chest) to hit the frozen Dragon once he\'s frozen by the Water Gun!');
            return;
          }
          BunnyAudio.play('door');
          engine.enterRoom('wb_2', 835, 345);
          return;
        }

        BunnyAudio.play('door');
        const routes = {
          to_house: ['house', 120, 355],
          front_door: ['playground', 875, 360],
          to_shop: ['shop', 122, 352],
          shop_exit: ['playground', 700, 342],
          to_cave: ['cave_outer', 855, 345],
          to_playground: ['playground', 105, 365],
          to_deep_cave: ['cave_deep', 845, 345],
          to_outer_cave: ['cave_outer', 115, 340],
          d1_back: ['cave_deep', 112, 348],
          d2_back: ['dungeon_1', 120, 345],
          ds_back: ['dungeon_2', 120, 345],
          d3_back: ['dungeon_spider', 120, 345],
          d3_warp_playground: ['playground', 492, 358],
          slide: ['slide_1', 835, 345],
          s1_back: ['playground', 492, 358],
          s2_back: ['slide_1', 120, 345],
          s3_back: ['slide_2', 120, 345],
          s4_back: ['slide_3', 120, 345],
          s4_warp_savannah: ['savannah', 140, 365],
          to_savannah: ['savannah', 140, 365],
          sav_to_playground: ['playground', 252, 348],
          sav_to_village: ['savannah_village', 124, 358],
          vil_to_savannah: ['savannah', 840, 356],
          to_savannah_dungeon: ['savannah_1', 835, 345],
          sav1_back: ['savannah_village', 665, 362],
          sav2_back: ['savannah_1', 120, 345],
          savf_back: ['savannah_2', 120, 345],
          sav3_back: ['savannah_fox', 120, 345],
          sav3_warp_forest: ['forest', 140, 365],
          to_forest: ['forest', 140, 365],
          for_to_playground: ['playground', 834, 350],
          for1_back: ['forest', 688, 356],
          for2_back: ['forest_1', 120, 345],
          for2_warp_house: ['house', 668, 348],
          wb1_back: ['house', 668, 348],
          wb2_back: ['wb_1', 120, 345],
          wb2_warp_village: ['savannah_village', 760, 362],
          lair_back: ['savannah_village', 760, 362]
        };
        if (routes[target.id]) {
          const [rm, rx, ry] = routes[target.id];
          engine.enterRoom(rm, rx, ry);
        }
        return;
      }
    }

    // 3. PLAYGROUND HOTSPOTS
    if (target.id === 'palm_left' || target.id === 'palm_slide' || target.id === 'palm_sunny') {
      const key = target.id.replace('palm_', '');
      const hitFlag = 'hit_palm_' + key;
      const cutFlag = 'cut_palm_' + key;

      if (state.flags[cutFlag]) {
        say('player', 'A neat little palm tree stump. Good lumber!');
        return;
      }

      // ACT 2: Cutting down palm tree with Sharp Iron to get Wood!
      if ((verb === 'Use' || verb === 'Hit') && (itemId === 'sharp_iron' || (verb === 'Use' && !itemId && state.inventory.includes('sharp_iron') && state.flags.evilBunnySpawned))) {
        if (!state.inventory.includes('sharp_iron')) {
          say('player', 'I need Sharp Iron to chop down a palm tree!');
          return;
        }
        engine.triggerActionAnim();
        state.flags[cutFlag] = true;
        BunnyAudio.play('chop');
        engine.spawnParticles(target.x + 35, target.y + 150, 'dust', 16);
        if (!state.flags.woodDropped && !state.flags.gotWood) {
          state.flags.woodDropped = true;
          state.woodDropX = target.x + 42;
          state.woodDropY = 330;
          say('player', 'TIMBERRR!! Used the sharp part of the iron to chop down the palm tree! Now I can PICK UP the Palm Wood!');
        } else {
          say('player', 'CHOP! Already got plenty of Palm Wood for my sword hilt.');
        }
        return;
      }

      if (verb === 'Look at') {
        if (state.inventory.includes('sharp_iron') && !state.flags.gotWood) {
          say('player', 'A sturdy palm tree! I can USE my Sharp Iron on it to chop it down for Palm Wood!');
        } else if (!state.flags[hitFlag]) {
          say('player', 'A swaying palm tree oozing sticky golden Tree Sap! A good whack might shake the sap right off.');
        } else {
          say('player', 'A swaying palm tree. Already whacked the sap loose from this one.');
        }
      } else if (verb === 'Hit' || verb === 'Push') {
        engine.triggerActionAnim();
        state.treeShake[target.id] = 1.0;
        BunnyAudio.play('thump');
        if (!state.flags[hitFlag]) {
          state.flags[hitFlag] = true;
          BunnyAudio.play('sap');
          engine.spawnParticles(target.x + 35, target.y + 135, 'sap', 12);
          say('player', 'WHACK! Nice — a juicy glob of sticky Tree Sap splatted onto the ground!');
        } else if (state.inventory.includes('sharp_iron') && !state.flags.gotWood) {
          say('player', 'Hitting it bare-handed won\'t chop it — USE the Sharp Iron on this palm tree to cut it down for Wood!');
        } else {
          say('player', 'Thump! All out of sap on this tree.');
        }
      } else {
        say('player', 'A tropical palm tree.');
      }
      return;
    }

    if (target.id === 'loose_wood') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotWood = true;
        engine.addItem('wood');
        BunnyAudio.play('pickup');
        engine.spawnParticles(state.woodDropX || 215, state.woodDropY || 332, 'spark', 10);
        say('player', 'Got the Palm Wood! Great for crafting my sword handle.');
      } else {
        say('player', 'Freshly chopped Palm Wood! I should PICK UP this wood.');
      }
      return;
    }

    if (target.id === 'palm_coconut') {
      if (verb === 'Use' && itemId === 'sharp_iron') {
        say('player', 'No way I\'m chopping THAT tree — those giant coconuts would bonk me flat! Let me use Sharp Iron on one of the other palm trees.');
      } else if (verb === 'Look at') {
        say('player', 'Whoa, that palm tree has huge heavy coconuts dangling right over my head. Better NOT hit this one!');
      } else if (verb === 'Hit' || verb === 'Push') {
        engine.triggerActionAnim();
        state.treeShake.palm_coconut = 1.0;
        BunnyAudio.play('bonk');
        engine.damagePlayer(1, 'OUCH!! A giant coconut bonked me right on the noggin!');
        say('bunny', 'Mama?!');
      } else {
        say('player', 'Those coconuts look suspiciously gravity-prone.');
      }
      return;
    }

    if (target.id === 'sap_left' || target.id === 'sap_slide' || target.id === 'sap_sunny') {
      const key = target.id.replace('sap_', '');
      const gotFlag = 'got_sap_' + key;
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags[gotFlag] = true;
        state.sapCount = (state.sapCount || 0) + 1;
        BunnyAudio.play('pickup');
        engine.spawnParticles(target.x + 16, target.y + 16, 'sap', 10);

        engine.removeItem('sap_1');
        engine.removeItem('sap_2');
        if (state.sapCount === 1) {
          engine.addItem('sap_1');
          say('player', 'Got some sticky Tree Sap! (1/3) Hit a couple more sap palm trees to make a full jar of Glue.');
        } else if (state.sapCount === 2) {
          engine.addItem('sap_2');
          say('player', 'Sticky! (2/3) One more sap-oozing palm tree and I\'ll have a full batch of Tree-Sap Glue!');
        } else {
          engine.addItem('glue');
          BunnyAudio.play('potion');
          say('player', 'Squish! Three globs of tree sap combined into a full jar of ultra-sticky Tree-Sap Glue!');
        }
      } else {
        say('player', 'A gooey glob of palm tree sap — I should PICK UP that!');
      }
      return;
    }

    if (target.id === 'slide') {
      say('player', 'The giant yellow playground slide where my bunny hatched from an egg!');
      return;
    }
    if (target.id === 'eggshells') {
      say('player', 'Speckled eggshell pieces from the bottom of the slide.');
      return;
    }

    // 4. SHOP HOTSPOTS
    if (target.id === 'shopkeeper') {
      if ((verb === 'Give' || verb === 'Use') && itemId === 'diamonds') {
        engine.removeItem('diamonds');
        state.flags.gotShield = true;
        engine.addItem('shield');
        BunnyAudio.play('buy');
        engine.spawnParticles(480, 210, 'magic', 18);
        say('shopkeeper', 'WHOA!! Sparkling Cave Diamonds!! Sold! Take my legendary Knight Shield — it\'ll block plants, werewolves, and mini spiders! (Careful though — rumor says the Big Cave Monster smashes right through shields!)');
        say('player', 'AWESOME! Now I\'ve got my Iron Sword AND Knight Shield! Time to enter the Cave Dungeon in the Deep Cave!');
        return;
      }
      if (verb === 'Look at') {
        say('player', 'Rocky the Raccoon! He runs the coolest adventure shop next to Palm Tree Playground.');
      } else if (verb === 'Talk to') {
        if (!state.flags.gotTape) {
          state.flags.gotTape = true;
          engine.addItem('tape');
          BunnyAudio.play('pickup');
          if (!state.flags.evilBunnySpawned) {
            say('shopkeeper', 'Hey neighbor! Take a Roll of Duct Tape on the house — never know when you\'ll need to tape something together!');
            say('shopkeeper', 'And if you ever find sparkling Cave Diamonds down in Echo Cave, bring \'em to me for my Knight Shield!');
          } else {
            say('shopkeeper', 'Hey neighbor! Heard you\'ve got an Evil Bunny problem! Take this Roll of Duct Tape on the house to wrap your sword!');
            say('shopkeeper', 'And if you want my Knight Shield over there, mine some Cave Diamonds with your sword and sell \'em to me!');
          }
        } else if (!state.flags.gotShield) {
          say('shopkeeper', 'Bring me sparkling Cave Diamonds mined with your Iron Sword, and I\'ll trade you my Knight Shield!');
        } else if (state.flags.evilBunnyDefeated) {
          say('shopkeeper', 'You conquered ALL SIX dungeons and beat the Evil Bunny himself in his secret lair below the Savannah bed?! True legend! Free Carrot Snacks forever!');
        } else if (state.flags.dragonBossDefeated) {
          say('shopkeeper', 'You beat the Workbench Dragon!! Now head to Savannah Village and drop into the final secret lair RIGHT BELOW THE BED to fight the Evil Bunny himself!');
        } else if (state.flags.workbenchDungeonOpen) {
          say('shopkeeper', 'A dungeon INSIDE your own Workbench?! Watch out for short Bed Bugs that slip under your Shield — grab their Water Gun to freeze the Flying Dragon!');
        } else if (state.flags.forestBossDefeated) {
          say('shopkeeper', 'You beat the Rolling Forest Boss!! Now head home to check underneath your Workbench!');
        } else if (state.flags.forestOpen) {
          say('shopkeeper', 'Another boss in THE FOREST?! Follow the green "TO THE FOREST" sign outside and chop the bottom of that giant tree open!');
        } else if (state.flags.savannahBossDefeated) {
          say('shopkeeper', 'You beat ALL THREE dungeons — Cave, Slide, AND the secret Savannah Dungeon?! Legend!! Free Carrot Snacks for life!');
        } else if (state.flags.savannahOpen) {
          say('shopkeeper', 'That Giant Evil Bunny ran off to THE SAVANNAH now?! Rumor says sleeping in the Savannah Village bed opens a secret dungeon!');
        } else if (state.flags.slideDungeonOpen) {
          say('shopkeeper', 'Yikes, the Giant Bunny cursed your Shield and opened a Slide Dungeon?! Remember to HOLD DOWN your Shield button — and grab free Carrot Snacks anytime!');
        } else {
          say('shopkeeper', 'Go get that Big Cave Monster, hero! Free Carrot Snacks on the counter anytime you need hearts!');
        }
      } else {
        say('shopkeeper', 'Welcome to Rocky\'s Adventure Shop! Talk to me or trade Cave Diamonds for my Shield!');
      }
      return;
    }

    if (target.id === 'shop_tape') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotTape = true;
        engine.addItem('tape');
        BunnyAudio.play('pickup');
        engine.spawnParticles(320, 200, 'spark', 10);
        say('shopkeeper', 'Take that Roll of Duct Tape on the house, pal! Every homemade sword needs good duct tape!');
      } else {
        say('player', 'A fresh roll of heavy-duty silver Duct Tape! I should PICK UP this tape.');
      }
      return;
    }

    if (target.id === 'shop_shield') {
      if ((verb === 'Use' || verb === 'Give') && itemId === 'diamonds') {
        engine.removeItem('diamonds');
        state.flags.gotShield = true;
        engine.addItem('shield');
        BunnyAudio.play('buy');
        engine.spawnParticles(804, 200, 'magic', 18);
        say('shopkeeper', 'Pleasure doing business!! Those Cave Diamonds are gorgeous — the Knight Shield is all yours!');
        say('player', 'YES! Sword and Shield ready! Let\'s head to the Cave Dungeon in the Deep Cave!');
      } else if (verb === 'Pick up') {
        say('shopkeeper', 'Whoa there! That Knight Shield costs Cave Diamonds! Mine some in the Deep Cave with a Sword and trade \'em to me!');
      } else {
        say('player', 'A gleaming royal-blue Knight Shield! The sign says "DIAMONDS ONLY!"');
      }
      return;
    }

    if (target.id === 'shop_snacks') {
      if (verb === 'Use' || verb === 'Pick up' || verb === 'Open') {
        if (state.hearts < state.maxHearts) {
          state.hearts = state.maxHearts;
          BunnyAudio.play('heal');
          engine.spawnParticles(state.player.x, state.player.y - 80, 'heart', 8);
          say('shopkeeper', 'Munch away! Full 5/5 hearts restored!');
        } else {
          say('shopkeeper', 'You\'re already at full 5/5 hearts! Come back for free snacks anytime the dungeon beats you up!');
        }
      } else {
        say('player', 'A jar of free crunchy Carrot Snacks to restore hearts!');
      }
      return;
    }

    // 5. HOUSE HOTSPOTS
    if (target.id === 'cloning_machine') {
      if (verb === 'Look at') {
        if (!state.flags.evilBunnySpawned) {
          say('player', 'My homemade Cloner 3000! Currently humming with unstable bunny-cloning energy.');
        } else if (window.BunnyArt && window.BunnyArt.getDayNightInfo && window.BunnyArt.getDayNightInfo(state.dayNightTime).isNight) {
          say('player', 'WHOA — the Cloner 3000 is warm, humming with cyan sparks, and covered in muddy monster footprints!! The dungeon enemies and bosses must be sneaking in at NIGHT to clone themselves!');
        } else {
          say('player', 'The Cloner 3000 is smoking slightly after the Evil Bunny blasted off toward the Cave Dungeon.');
        }
      } else if (verb === 'Hit' || verb === 'Push' || verb === 'Open') {
        if (!state.flags.evilBunnySpawned) {
          BunnyAudio.play('zap');
          state.clonerFlash = 0.45;
          engine.damagePlayer(1, 'YOWCH! Static shock from the Cloner 3000!');
        } else {
          say('player', 'Definitely NOT turning that machine back on!');
        }
      } else if ((verb === 'Use' || verb === 'Give') && itemId === 'potion' && !state.flags.evilBunnySpawned) {
        engine.startEvilBunnyCutscene();
      } else {
        say('player', 'My trusty (and slightly catastrophic) Cloner 3000.');
      }
      return;
    }

    if (target.id === 'recipe_note') {
      if (!state.flags.evilBunnySpawned) {
        say('player', 'My lab note reads: "BUNNY POTION: Gather IRON, COAL, and LITTERED ELECTRONICS from the Cave, plus TREE-SAP GLUE by hitting palm trees, then PUSH them together on the Workbench!"');
      } else if (state.flags.evilBunnyDefeated) {
        say('player', 'My adventure checklist is 100% DONE: ALL SIX dungeons conquered and the Evil Bunny cured!!');
      } else if (state.flags.finalLairOpen) {
        say('player', 'FINAL SHOWDOWN PLAN: "Drop below the Savannah Village bed onto the 3 platforms! Watch out for the Killer Bunny\'s FIRE when he turns the right corner in front of the second pad!"');
        say('player', '"Wait until he runs to the OTHER SIDE, run into the MIDDLE of the big platform, SLASH him with your Sword, then GET OUT OF THE WAY when he notices you! Repeat 10 TIMES to win!"');
      } else if (state.flags.workbenchDungeonOpen) {
        say('player', 'Workbench Dungeon Plan: "Shrink into the miniature hatch RIGHT UNDERNEATH my Workbench -> defeat the short Bed Bugs (watch out, they go RIGHT THROUGH your Shield!) to drop a WATER GUN!"');
        say('player', '"Then face the Flying Dragon Boss who circles the room and swoops into the middle: squirt him with the WATER GUN (G) to FREEZE him, then hit him ONCE with a DART (R) before he defreezes!"');
      } else if (state.flags.forestOpen) {
        say('player', 'Secret Forest Plan: "Follow the TO THE FOREST sign -> chop down the bottom of the Giant Forest Tree -> stab the Apple-Launching Tree (dodge apples!) to get the Boomerang!"');
        say('player', '"Then in the Forest Boss Room: dodge into the CORNERS away from the middle Poison Pool, hit the Rolling Boss with the BOOMERANG (T), defeat the Mini Bosses he spits from the ceiling — repeat 5 times!"');
      } else if (state.flags.savannahOpen) {
        say('player', 'Final Chapter Note: "Travel to THE SAVANNAH -> head east to Savannah Village -> SLEEP in the cozy Village Bed to trigger the SECRET OPENING to the Savannah Dungeon!"');
        say('player', '"Defeat Hyenas, Scorpions, and Arctic Foxes -> grab the falling REFLECT SHIELD -> reflect the Savannah Boss\'s Slimeballs back at him to FREEZE him and strike with your Sword!"');
      } else if (state.flags.slideDungeonOpen) {
        say('player', 'Emergency Addendum: "Enter the glowing Slide Dungeon! Defeat Zombies, Skeletons, and Mini Slime Bosses -> OPEN the Treasure Chest for Slide Darts!"');
        say('player', '"Remember the Curse: HOLD DOWN the Shield button to block the Slide Boss, throw a Dart (R), then strike him with the Iron Sword!"');
      } else {
        say('player', 'I scribbled a new emergency plan: "1. Mine SHARP IRON in Deep Cave -> chop Palm Tree for WOOD -> spear Cave Bat for BAT GOOP -> get DUCT TAPE at Rocky\'s Shop -> craft IRON SWORD on Workbench!"');
        say('player', '"2. Mine DIAMONDS with Sword -> sell to Rocky for KNIGHT SHIELD -> clear Cave Dungeon & Spider Nest (Bow & Arrows) -> freeze Big Cave Monster with an Arrow and strike him twice!"');
      }
      return;
    }

    if (target.id === 'fridge') {
      if (verb === 'Open' || verb === 'Use') {
        if (state.hearts < state.maxHearts) {
          state.hearts = state.maxHearts;
          BunnyAudio.play('heal');
          engine.spawnParticles(state.player.x, state.player.y - 80, 'heart', 8);
          say('player', 'Ahh! Ice-cold Carrot Juice! All 5 hearts fully restored!');
        } else {
          say('player', 'Already at full 5/5 hearts! Great to know Carrot Juice is always stocked here.');
        }
      } else {
        say('player', 'My retro fridge stocked with healing Carrot Juice!');
      }
      return;
    }

    if (target.id === 'clone_bunny') {
      if ((verb === 'Give' || verb === 'Use') && itemId === 'potion' && !state.flags.evilBunnySpawned) {
        engine.startEvilBunnyCutscene();
        return;
      }
      if (state.flags.evilBunnyDefeated) {
        BunnyAudio.play('mama');
        say('clone', 'Mama! Okay, for REAL this time — you beat me fair and square in my secret lair below the bed! Thanks for conquering ALL SIX dungeons and curing me!');
      } else if (verb === 'Talk to') {
        BunnyAudio.play('mama');
        say('clone', 'MAMA!! *BZZT!* SHINY BUTTON!!');
        say('player', 'Hang tight! I\'m making a Bunny Potion to calm you down!');
      } else {
        say('player', 'The zappy Clone Bunny! I need to GIVE it the Bunny Potion.');
      }
      return;
    }

    if (target.id === 'workbench') {
      // ACT 1: Crafting Bunny Potion
      if (!state.flags.potionCrafted) {
        const wb = state.workbench;
        const craftKeys = ['iron', 'coal', 'electronics', 'glue'];
        const prettyNames = { iron: 'Iron', coal: 'Coal', electronics: 'Littered Electronics', glue: 'Tree-Sap Glue' };
        const missingList = craftKeys.filter((k) => !wb[k]).map((k) => prettyNames[k]);

        if (verb === 'Look at') {
          const placedList = craftKeys.filter((k) => wb[k]).map((k) => prettyNames[k]);
          if (placedList.length === 0) {
            say('player', 'My Workbench! Put Iron, Coal, Littered Electronics, and Tree-Sap Glue here, then PUSH them together!');
          } else if (missingList.length > 0) {
            say('player', `On the Workbench: ${placedList.join(', ')}. Still need: ${missingList.join(', ')}.`);
          } else {
            say('player', 'Everything is glued up! Use PUSH on the Workbench to squish them into the Bunny Potion!');
          }
          return;
        }
        if (verb === 'Use' || verb === 'Give') {
          if (itemId && craftKeys.includes(itemId)) {
            wb[itemId] = true;
            engine.removeItem(itemId);
            BunnyAudio.play('sap');
            engine.spawnParticles(650, 224, 'spark', 8);
            const rem = craftKeys.filter((k) => !wb[k]).map((k) => prettyNames[k]);
            say('player', rem.length === 0
              ? 'All 4 potion parts are on the Workbench! Now PUSH them together!'
              : `Placed ${ITEMS[itemId].name}! Still need: ${rem.join(', ')}.`);
            return;
          }
          const held = craftKeys.filter((k) => state.inventory.includes(k));
          if (held.length > 0) {
            held.forEach((k) => { wb[k] = true; engine.removeItem(k); });
            BunnyAudio.play('sap');
            const rem = craftKeys.filter((k) => !wb[k]).map((k) => prettyNames[k]);
            say('player', rem.length === 0
              ? 'All 4 ingredients are ready! Now use PUSH on the Workbench!'
              : `Placed ${held.map((k) => prettyNames[k]).join(', ')}! Still need: ${rem.join(', ')}.`);
          } else {
            say('player', 'I need Iron, Coal, Littered Electronics, and Tree-Sap Glue for the Bunny Potion.');
          }
          return;
        }
        if (verb === 'Push') {
          const held = craftKeys.filter((k) => state.inventory.includes(k));
          held.forEach((k) => { wb[k] = true; engine.removeItem(k); });
          if (hasWbAll()) {
            engine.triggerActionAnim();
            BunnyAudio.play('push');
            setTimeout(() => BunnyAudio.play('potion'), 220);
            wb.iron = wb.coal = wb.electronics = wb.glue = false;
            state.flags.potionCrafted = true;
            engine.addItem('potion');
            engine.spawnParticles(650, 222, 'magic', 24);
            say('player', 'HNNNNGH—SQUISH!! Pushed the Iron, Coal, and Littered Electronics together with Tree-Sap Glue!');
            say('player', 'One sparkling Bunny Potion! Let\'s GIVE it to the Zappy Clone Bunny!');
          } else {
            const rem = craftKeys.filter((k) => !wb[k]).map((k) => prettyNames[k]);
            say('player', `Still missing for the Potion: ${rem.join(', ')}!`);
          }
          return;
        }
        say('player', 'My Workbench! Perfect for gluing potion materials together.');
        return;
      }

      // ACT 2: Crafting the IRON SWORD!
      if (state.flags.evilBunnySpawned && !state.flags.swordCrafted) {
        const swb = state.swordBench;
        const swordKeys = ['sharp_iron', 'wood', 'bat_goop', 'tape'];
        const prettyNames = { sharp_iron: 'Sharp Iron', wood: 'Palm Wood', bat_goop: 'Bat Goop', tape: 'Duct Tape' };
        const missing = () => swordKeys.filter((k) => !swb[k]).map((k) => prettyNames[k]);

        if (verb === 'Look at') {
          const placed = swordKeys.filter((k) => swb[k]).map((k) => prettyNames[k]);
          if (placed.length === 0) {
            say('player', 'To craft an Iron Sword, put Sharp Iron, Palm Wood, Bat Goop, and Duct Tape here, then PUSH them together!');
          } else if (missing().length > 0) {
            say('player', `Sword parts on Workbench: ${placed.join(', ')}. Still need: ${missing().join(', ')}.`);
          } else {
            say('player', 'All sword parts are lined up! Use PUSH on the Workbench to glue & tape the Iron Sword together!');
          }
          return;
        }

        if (verb === 'Use' || verb === 'Give') {
          if (itemId && swordKeys.includes(itemId)) {
            if (itemId === 'sharp_iron' && (!state.flags.gotWood || !state.flags.batDefeated)) {
              say('player', 'Hold on! I still need my Sharp Iron to chop down a palm tree for Wood and spear the Cave Bat for Bat Goop first!');
              return;
            }
            swb[itemId] = true;
            engine.removeItem(itemId);
            BunnyAudio.play('sap');
            engine.spawnParticles(650, 224, 'spark', 10);
            say('player', missing().length === 0
              ? 'All 4 sword parts are ready! Use PUSH on the Workbench to assemble the Iron Sword!'
              : `Placed ${prettyNames[itemId]} on the Workbench! Still need: ${missing().join(', ')}.`);
            return;
          }
          const held = swordKeys.filter((k) => state.inventory.includes(k));
          if (held.length > 0) {
            // Don't place sharp_iron prematurely if wood or bat_goop still missing!
            const safeHeld = held.filter((k) => !(k === 'sharp_iron' && (!state.flags.gotWood || !state.flags.batDefeated)));
            if (safeHeld.length === 0) {
              say('player', 'Keep hold of that Sharp Iron until I chop a palm tree for Wood AND spear the Cave Bat for Bat Goop!');
              return;
            }
            safeHeld.forEach((k) => { swb[k] = true; engine.removeItem(k); });
            BunnyAudio.play('sap');
            say('player', missing().length === 0
              ? 'All 4 sword parts ready! Use PUSH on the Workbench to craft the Iron Sword!'
              : `Placed ${safeHeld.map((k) => prettyNames[k]).join(', ')}! Still need: ${missing().join(', ')}.`);
          } else {
            say('player', 'To make my Iron Sword I need: Sharp Iron, Palm Wood, Bat Goop, and Duct Tape!');
          }
          return;
        }

        if (verb === 'Push') {
          const canPlaceSharp = state.flags.gotWood && state.flags.batDefeated;
          swordKeys.forEach((k) => {
            if (state.inventory.includes(k) && (k !== 'sharp_iron' || canPlaceSharp)) {
              swb[k] = true;
              engine.removeItem(k);
            }
          });
          if (hasSwbAll()) {
            engine.triggerActionAnim();
            BunnyAudio.play('push');
            setTimeout(() => BunnyAudio.play('potion'), 220);
            swb.sharp_iron = swb.wood = swb.bat_goop = swb.tape = false;
            state.flags.swordCrafted = true;
            engine.addItem('sword');
            engine.spawnParticles(650, 222, 'magic', 26);
            say('player', 'GLUE! TAPE! SQUISH!! Behold — my mighty IRON SWORD!!');
            say('player', 'Now I can go back into the Deep Cave, mine Cave Diamonds out of the Diamond Rock, and trade them at Rocky\'s Shop for a Knight Shield!');
          } else {
            say('player', `I can\'t build the Iron Sword yet — still missing: ${missing().join(', ')}!`);
          }
          return;
        }
        say('player', 'My Workbench — ready to forge an Iron Sword!');
        return;
      }

      say('player', 'My legendary Workbench! It crafted a potion AND an Iron Sword!');
      return;
    }

    // 6. OUTER CAVE HOTSPOTS
    if (target.id === 'coal_seam') {
      if (verb === 'Look at') {
        say('player', state.flags.coalKnocked ? 'Already knocked loose all the coal I need.' : 'A rich vein of glossy black Coal! Try using HIT to knock a chunk loose.');
      } else if (verb === 'Hit' || verb === 'Push') {
        engine.triggerActionAnim();
        BunnyAudio.play('thump');
        if (!state.flags.coalKnocked) {
          state.flags.coalKnocked = true;
          engine.spawnParticles(300, 275, 'dust', 12);
          say('player', 'CRACK! A shiny chunk of Coal tumbled onto the cave floor!');
        } else {
          say('player', 'Already knocked loose a great chunk of Coal.');
        }
      } else {
        say('player', 'It\'s stuck in the wall — try HIT!');
      }
      return;
    }

    if (target.id === 'loose_coal') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotCoal = true;
        engine.addItem('coal');
        BunnyAudio.play('pickup');
        engine.spawnParticles(316, 318, 'spark', 8);
        say('player', 'Got the Coal!');
      } else {
        say('player', 'A chunk of Coal — I should PICK UP that!');
      }
      return;
    }

    if (target.id === 'litter_box') {
      if (verb === 'Open') {
        if (!state.flags.litterOpened) {
          engine.triggerActionAnim();
          state.flags.litterOpened = true;
          BunnyAudio.play('push');
          engine.spawnParticles(668, 265, 'dust', 8);
          say('player', 'Aha! People littered old Electronics right in this box! Now I can PICK UP the Littered Electronics.');
        } else {
          say('player', 'Already wide open.');
        }
      } else if (verb === 'Pick up' || verb === 'Use') {
        if (!state.flags.litterOpened) {
          say('player', 'The lid is shut — OPEN the box first!');
        } else if (!state.flags.gotElectronics) {
          state.flags.gotElectronics = true;
          engine.addItem('electronics');
          BunnyAudio.play('pickup');
          engine.spawnParticles(668, 265, 'spark', 10);
          say('player', 'Yoink! Got the Littered Electronics!');
        } else {
          say('player', 'Empty box.');
        }
      } else {
        say('player', !state.flags.litterOpened
          ? 'Somebody dumped an E-Waste box right under a NO LITTERING sign! Let\'s OPEN it!'
          : !state.flags.gotElectronics
            ? 'Discarded Littered Electronics inside! Let\'s PICK UP them.'
            : 'An empty cardboard E-Waste box.');
      }
      return;
    }

    if (target.id === 'cave_bat') {
      // ACT 2: Spear the Bat with the pointy part of the Sharp Iron!
      if ((verb === 'Use' || verb === 'Hit') && (itemId === 'sharp_iron' || (verb === 'Use' && !itemId && state.inventory.includes('sharp_iron')))) {
        if (!state.inventory.includes('sharp_iron')) {
          say('player', 'I need something sharp and pointy to spear that grumpy bat!');
          return;
        }
        engine.triggerActionAnim();
        state.flags.batDefeated = true;
        BunnyAudio.play('spear');
        BunnyAudio.play('enemy_die');
        engine.spawnParticles(350, 140, 'magic', 18);
        say('player', 'POKE!! Speared the grumpy Cave Bat right off the ceiling with the pointy part of the Sharp Iron!');
        say('player', 'Whoa — it dropped a glob of super-sticky Bat Goop! I can PICK UP that Bat Goop to glue my sword together!');
        return;
      }

      if (verb === 'Look at') {
        if (state.inventory.includes('sharp_iron')) {
          say('player', 'That grumpy Cave Bat! I can USE the pointy Sharp Iron to spear it and get sticky glue for my sword!');
        } else {
          say('player', 'A very grumpy Cave Bat hanging upside down. Definitely looks like a biter if poked bare-handed.');
        }
      } else if (verb === 'Talk to') {
        say('bat', 'Hey! Some of us are trying to nap up here! Keep your noisy bunny away from my ceiling!');
        say('bunny', 'Mama?');
      } else if (verb === 'Hit' || verb === 'Push' || verb === 'Pick up') {
        state.batSwoop = 1.0;
        BunnyAudio.play('bonk');
        engine.damagePlayer(1, 'YIKES! The Grumpy Cave Bat swooped down and bonked my head! I\'d need Sharp Iron to spear it!');
      } else {
        say('bat', 'Zzz... buzz off, grownup...');
      }
      return;
    }

    if (target.id === 'loose_bat_goop') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotBatGoop = true;
        engine.addItem('bat_goop');
        BunnyAudio.play('sap');
        BunnyAudio.play('pickup');
        engine.spawnParticles(355, 316, 'magic', 10);
        say('player', 'Eww... yet awesome! Got sticky Bat Goop to glue my sword together!');
      } else {
        say('player', 'Super-sticky Bat Goop! I should PICK UP that!');
      }
      return;
    }

    if (target.id === 'stalactite') {
      if (verb === 'Hit' || verb === 'Push') {
        engine.triggerActionAnim();
        BunnyAudio.play('bonk');
        engine.spawnParticles(500, 175, 'dust', 10);
        engine.damagePlayer(1, 'OW!! A loose rock pebble bonked my head!');
      } else {
        say('player', 'A wobbly stalactite overhead. Definitely NOT worth hitting.');
      }
      return;
    }

    // 7. DEEP CAVE HOTSPOTS
    if (target.id === 'to_dungeon_1' && !state.flags.evilBunnySpawned) {
      say('player', 'A spooky ancient stone gate sealed tightly shut.');
      return;
    }

    if (target.id === 'minecart') {
      if (verb === 'Push' || verb === 'Hit') {
        if (!state.flags.minecartPushed) {
          engine.triggerActionAnim();
          state.flags.minecartPushed = true;
          state.minecartMoving = true;
          BunnyAudio.play('minecart');
          say('player', 'HEAVE-HO!! *CRASH!!* Knocked a gleaming chunk of Iron right off the vein!');
        } else {
          say('player', 'It\'s wedged snugly against the bumper now.');
        }
      } else {
        say('player', state.flags.minecartPushed ? 'The pushed minecart.' : 'A heavy Rusted Minecart blocking the Iron Vein! Let\'s PUSH it!');
      }
      return;
    }

    if (target.id === 'iron_vein') {
      // ACT 2: Keep mining the Iron Vein for Sharp Iron!
      if (state.flags.evilBunnySpawned && !state.flags.sharpIronMined) {
        if (verb === 'Hit' || verb === 'Use' || verb === 'Pick up' || verb === 'Push') {
          engine.triggerActionAnim();
          state.flags.sharpIronMined = true;
          BunnyAudio.play('mine');
          engine.spawnParticles(575, 260, 'spark', 16);
          say('player', 'CLANG!! Kept mining the Iron Vein and broke off super-pointy Sharp Iron shards! Let\'s PICK UP the Sharp Iron!');
          return;
        }
        say('player', 'More gleaming iron! I should HIT it to mine Sharp Iron shards for cutting trees, spearing the bat, and making a sword!');
        return;
      }

      if (!state.flags.minecartPushed) {
        say('player', 'The Rusted Minecart is in the way! PUSH the minecart first.');
      } else if (!state.flags.gotIron) {
        say('player', 'There\'s already a loose Iron Chunk on the floor — PICK UP that!');
      } else {
        say('player', 'A glittering underground Iron Vein.');
      }
      return;
    }

    if (target.id === 'loose_iron') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotIron = true;
        engine.addItem('iron');
        BunnyAudio.play('pickup');
        engine.spawnParticles(574, 312, 'spark', 10);
        say('player', 'Awesome! Picked up the Iron!');
      } else {
        say('player', 'Pure cave Iron! I should PICK UP that.');
      }
      return;
    }

    if (target.id === 'loose_sharp_iron') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotSharpIron = true;
        engine.addItem('sharp_iron');
        BunnyAudio.play('pickup');
        engine.spawnParticles(576, 316, 'spark', 12);
        say('player', 'Got the Sharp Iron! I can USE this on a Palm Tree outside to chop Wood, AND USE it on the Cave Bat to spear it!');
      } else {
        say('player', 'Razor-sharp pointy Iron shards! I should PICK UP them.');
      }
      return;
    }

    if (target.id === 'diamond_rock') {
      // ACT 3: Mine Diamonds out of the rock using the Iron Sword!
      if ((verb === 'Use' && itemId === 'sword') || ((verb === 'Hit' || verb === 'Use') && state.inventory.includes('sword'))) {
        if (!state.flags.diamondsMined) {
          engine.triggerActionAnim();
          state.flags.diamondsMined = true;
          BunnyAudio.play('mine');
          engine.spawnParticles(418, 255, 'magic', 20);
          say('player', 'CLANG!! CHING!! My Iron Sword cracked the rock wide open and mined out sparkling Cave Diamonds!');
        } else {
          say('player', 'Already mined all the Diamonds out of this rock!');
        }
        return;
      }

      if (state.flags.diamondsMined) {
        say('player', 'The rock wall where I mined those gorgeous Cave Diamonds.');
      } else {
        say('player', 'WHOA! Sparkling Diamonds trapped deep inside hard cave rock! Bare hands won\'t work — I need to craft my IRON SWORD and use it to mine these out!');
      }
      return;
    }

    if (target.id === 'loose_diamonds') {
      if (verb === 'Pick up' || verb === 'Use') {
        state.flags.gotDiamonds = true;
        engine.addItem('diamonds');
        BunnyAudio.play('buy');
        engine.spawnParticles(420, 314, 'magic', 14);
        say('player', 'WOOHOO!! Pure Cave Diamonds! Let\'s sell these to Rocky at the Shop for the Knight Shield!');
      } else {
        say('player', 'Sparkling Cave Diamonds! PICK UP those beauties!');
      }
      return;
    }

    if (target.id === 'slide_chest') {
      if (!state.flags.openedSlideChest) {
        if (verb === 'Open' || verb === 'Pick up' || verb === 'Use') {
          engine.triggerActionAnim();
          state.flags.openedSlideChest = true;
          engine.addItem('dart');
          BunnyAudio.play('chest');
          engine.spawnParticles(460, 300, 'magic', 24);
          say('player', 'JACKPOT!! Opened the Treasure Chest and got SLIDE DARTS!!');
          say('player', 'Press R (or click 🎯 DART) to throw a dart at the Slide Boss, then strike him with my Iron Sword! Head left to the Slide Boss Lair!');
        } else {
          say('player', 'A gleaming Treasure Chest that appeared after beating the Mini Slime Bosses! Let\'s OPEN it!');
        }
      } else {
        say('player', 'Already grabbed the Slide Darts from this chest!');
      }
      return;
    }

    if (target.id === 'bow_drop') {
      if (state.bowPickup) {
        engine.collectBowPickup();
      }
      return;
    }

    if (target.id === 'reflect_shield_drop') {
      if (state.reflectShieldPickup && !state.reflectShieldPickup.falling) {
        engine.collectReflectShieldPickup();
      }
      return;
    }

    if (target.id === 'water_gun_drop') {
      if (state.waterGunPickup) {
        engine.collectWaterGunPickup();
      }
      return;
    }

    if (target.id === 'giant_crystals') {
      say('player', 'Gorgeous glowing cave crystals!');
      return;
    }

    // 8. SAVANNAH & SAVANNAH VILLAGE HOTSPOTS!
    if (target.id === 'sav_waterhole') {
      say('player', 'A crystal-clear golden Savannah watering hole! I can see acacia reflections shimmering on the water.');
      return;
    }
    if (target.id === 'sav_acacia') {
      say('player', 'An iconic flat-topped African Umbrella Acacia tree swaying in the warm golden breeze.');
      return;
    }
    if (target.id === 'village_campfire') {
      say('player', 'A cozy crackling village campfire sending warm golden embers up into the sunset sky.');
      return;
    }
    if (target.id === 'village_elder') {
      if (verb === 'Talk to' || verb === 'Use') {
        if (state.hearts < state.maxHearts) {
          state.hearts = state.maxHearts;
          BunnyAudio.play('heal');
          engine.spawnParticles(state.player.x, state.player.y - 80, 'heart', 8);
        }
        if (state.flags.savannahBossDefeated) {
          say('elder', 'Hail, Hero of the Savannah! You defeated the Evil Bunny\'s Golden Lion Boss and brought peace to our village!');
        } else if (!state.flags.savannahSecretOpen) {
          say('elder', 'Welcome, traveler! A giant angry bunny stomped through here muttering about hiding a new boss underground...');
          say('elder', 'Ancient village legend says if you SLEEP in our woven Village Bed over there, its weight triggers a SECRET OPENING to the hidden dungeon!');
        } else {
          say('elder', 'You triggered the secret Savannah Dungeon opening! Rest at the bed anytime to restore hearts — and remember to HOLD your Shield inside!');
        }
      } else {
        say('player', 'The wise Savannah Village Elder! Let\'s TALK to him for clues.');
      }
      return;
    }
    if (target.id === 'village_bed') {
      if (verb === 'Look at') {
        say('player', state.flags.savannahSecretOpen
          ? 'The cozy woven Savannah Village Bed! Sleeping in it triggered the secret dungeon opening on the right!'
          : 'A super cozy woven Savannah Bed under a thatched canopy! Something underneath the wooden frame feels spring-loaded... I should USE it to sleep!');
      } else {
        engine.startSleepBedCutscene();
      }
      return;
    }

    // 9. FOREST HOTSPOTS!
    if (target.id === 'forest_tree_base') {
      if (verb === 'Look at') {
        say('player', 'The bottom of this colossal hollow Forest Tree has cracked glowing bark! I bet I can CHOP (HIT or USE my Iron Sword on) the bottom of the tree down to uncover a secret dungeon!');
        return;
      }
      const hasBlade = state.inventory.includes('sword') || state.inventory.includes('sharp_iron') || itemId === 'sword' || itemId === 'sharp_iron';
      if (!hasBlade) {
        say('player', 'Oof, too thick for bare hands! I need my Iron Sword (or Sharp Iron) to chop the bottom of this tree down!');
        return;
      }
      engine.triggerActionAnim();
      state.flags.forestSecretOpen = true;
      state.screenShake = 0.65;
      BunnyAudio.play('chop');
      BunnyAudio.play('secret');
      engine.spawnParticles(595, 290, 'dust', 22);
      engine.spawnParticles(595, 286, 'magic', 20);
      say('player', 'CHOP!! CRACK!! Chopped right through the bottom of the tree — a SECRET FOREST DUNGEON opened up inside!!');
      return;
    }

    say('player', 'Hmm, I don\'t think that\'ll do much.');
  }

  function handleInventoryCombine(engine, verb, itemA, itemB) {
    const say = (speaker, text) => engine.queueSpeech(speaker, text);
    const pair = [itemA, itemB];
    const potionItems = ['iron', 'coal', 'electronics', 'glue'];
    const swordItems = ['sharp_iron', 'wood', 'bat_goop', 'tape'];
    if (pair.every((x) => potionItems.includes(x))) {
      say('player', 'Let\'s put the potion ingredients on my Workbench at Your House and PUSH them together with Tree-Sap Glue!');
      return;
    }
    if (pair.every((x) => swordItems.includes(x))) {
      say('player', 'Let\'s put Sharp Iron, Palm Wood, Bat Goop, and Duct Tape on my Workbench at Your House and PUSH them together into an Iron Sword!');
      return;
    }
    say('player', 'Those two don\'t combine directly — try using them on my Workbench or in the world!');
  }

  window.BunnyWorldData = {
    ITEMS,
    isSlideDungeonRoom,
    isSavannahDungeonRoom,
    isForestDungeonRoom,
    isWorkbenchDungeonRoom,
    isFinalLairRoom,
    isDungeonRoom,
    getRoomData,
    getHint,
    handleInteraction,
    handleInventoryCombine
  };
})();
