// js/engine.js — 2D SCUMM Engine, Cutscenes, Follower AI & Dungeon Sword-and-Shield Combat
(function () {
  const CANVAS_W = 960;
  const CANVAS_H = 600;
  const SCENE_H = 420;
  const SENTENCE_H = 32;
  const UI_Y = SCENE_H + SENTENCE_H; // 452

  const VERBS = [
    'Walk to', 'Look at', 'Talk to',
    'Pick up', 'Use', 'Hit',
    'Push', 'Open', 'Give'
  ];

  const VERB_RECTS = VERBS.map((verb, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    return {
      verb,
      x: 16 + col * 108,
      y: UI_Y + 8 + row * 44,
      w: 102,
      h: 38
    };
  });

  const INV_RECTS = [];
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    INV_RECTS.push({
      slot: i,
      x: 356 + col * 147,
      y: UI_Y + 8 + row * 66,
      w: 140,
      h: 60
    });
  }

  class BunnyGameEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 0;
      this.lastTs = 0;
      this.mouse = { x: 480, y: 240 };
      this.keys = {};
      this.rightMouseHeld = false;
      this.blockBtnHeld = false;
      this.touchBlockHeld = false;
      this.touchSprintHeld = false;
      this.touchMove = { x: 0, y: 0 };
      this.isTouchDevice = Boolean(
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
        'ontouchstart' in window ||
        (navigator && navigator.maxTouchPoints > 0)
      );
      this.speechBubbleRect = null;
      this._lastTouchTime = 0;
      this._touchUI = null;
      this.hoveredHotspot = null;
      this.hoveredEnemy = null;
      this.hoveredVerb = null;
      this.hoveredInv = null;
      this.started = false;
      this.savedStateBeforeReplay = null;
      this.cheatBuffer = '';

      this.resetState(true);
      this.bindEvents();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    resetState(playIntro) {
      this.savedStateBeforeReplay = null;
      this.state = {
        mode: playIntro ? 'intro' : 'play', // 'intro', 'play', 'clone_cutscene', 'evil_cutscene', 'victory', 'fainted'
        room: 'playground',
        hearts: 5,
        maxHearts: 5,
        dayNightTime: 240, // 0..300 = Day (5 min), 300..600 = Night (5 min). Starts at 240 (Afternoon -> first night in 1 min!)
        damageFlash: 0,
        clonerFlash: 0,
        batSwoop: 0,
        minecartX: 565,
        minecartMoving: false,
        sapCount: 0,
        woodDropX: 215,
        woodDropY: 332,
        treeShake: {},
        flags: {
          eggCracked: !playIntro,
          bunnyCloned: false,
          hit_palm_left: false,
          hit_palm_slide: false,
          hit_palm_sunny: false,
          got_sap_left: false,
          got_sap_slide: false,
          got_sap_sunny: false,
          coalKnocked: false,
          gotCoal: false,
          litterOpened: false,
          gotElectronics: false,
          minecartPushed: false,
          gotIron: false,
          potionCrafted: false,
          potionGiven: false,
          // Acts 2-4
          evilBunnySpawned: false,
          sharpIronMined: false,
          gotSharpIron: false,
          cut_palm_left: false,
          cut_palm_slide: false,
          cut_palm_sunny: false,
          woodDropped: false,
          gotWood: false,
          batDefeated: false,
          gotBatGoop: false,
          gotTape: false,
          swordCrafted: false,
          diamondsMined: false,
          gotDiamonds: false,
          gotShield: false,
          bossDefeated: false,
          // Act 5: Slide Dungeon & Shield Curse
          shieldCursed: false,
          slideDungeonOpen: false,
          openedSlideChest: false,
          slideBossDefeated: false,
          // Act 6: The Savannah, Village Bed Secret & Savannah Dungeon
          savannahOpen: false,
          savannahSecretOpen: false,
          savannahBossDefeated: false,
          // Act 7: The Forest, Choppable Tree, Apple Tree & 5-Cycle Rolling Poison Boss
          forestOpen: false,
          forestSecretOpen: false,
          forestBossDefeated: false,
          // Act 8: Inside-the-Workbench Dungeon (Short Bed Bugs -> Water Gun -> Flying Dragon Boss!)
          workbenchDungeonOpen: false,
          dragonBossDefeated: false,
          // Act 9: Final Secret Lair Below Savannah Village Bed (No Other Rooms -> Evil Bunny Boss!)
          finalLairOpen: false,
          evilBunnyDefeated: false
        },
        workbench: {
          iron: false,
          coal: false,
          electronics: false,
          glue: false
        },
        swordBench: {
          sharp_iron: false,
          wood: false,
          bat_goop: false,
          tape: false
        },
        dungeonCleared: {
          dungeon_1: false,
          dungeon_2: false,
          dungeon_spider: false,
          dungeon_3: false,
          slide_1: false,
          slide_2: false,
          slide_3: false,
          slide_4: false,
          savannah_1: false,
          savannah_2: false,
          savannah_fox: false,
          savannah_3: false,
          forest_1: false,
          forest_2: false,
          wb_1: false,
          wb_2: false,
          evil_bunny_lair: false
        },
        dungeonEnemies: [],
        projectiles: [],
        playerArrows: [],
        playerDarts: [],
        playerBoomerangs: [],
        playerWater: [],
        heartPickups: [],
        bowPickup: null,
        reflectShieldPickup: null,
        waterGunPickup: null,
        screenShake: 0,
        bossShieldWarned: false,
        appleShieldWarned: false,
        bedbugShieldWarned: false,
        backstabWarned: false,
        inventory: [],
        activeVerb: 'Walk to',
        selectedItem: null,
        player: {
          x: playIntro ? 180 : 445,
          y: 368,
          targetX: playIntro ? 180 : 445,
          targetY: 368,
          facing: 1,
          walkPhase: 0,
          isWalking: false,
          actionAnim: 0,
          dizzy: 0,
          stepTimer: 0,
          slashAnim: 0,
          slashCooldown: 0,
          arrowCooldown: 0,
          dartCooldown: 0,
          boomerangCooldown: 0,
          waterCooldown: 0,
          isBlocking: false,
          blockToggle: false,
          invulnTimer: 0,
          pendingEnemy: null,
          stamina: 100,
          maxStamina: 100,
          isSprinting: false,
          sprintToggle: false,
          staminaExhausted: false,
          staminaRegenDelay: 0,
          sprintDustTimer: 0
        },
        bunny: {
          visible: !playIntro,
          x: 505,
          y: 366,
          facing: -1,
          hopPhase: 0,
          hopHeight: 0
        },
        cloneBunny: {
          x: 340,
          y: 344,
          vx: 75,
          facing: 1,
          hopPhase: 0,
          hopHeight: 0,
          isEvil: false
        },
        giantBunny: {
          visible: false,
          x: 240,
          y: 374,
          facing: 1,
          hopPhase: 0,
          hopHeight: 0,
          scale: 1.0
        },
        pendingAction: null,
        speechQueue: [],
        activeSpeech: null,
        particles: [],
        confetti: [],
        intro: {
          step: 0,
          timer: 0,
          eggVisible: false,
          eggX: 386,
          eggY: 162,
          eggT: 0,
          eggRot: 0
        },
        cutscene: {
          step: 0,
          timer: 0
        }
      };

      if (playIntro && this.started) {
        this.beginIntroCinematic();
      }
      if (window.BunnyAudio) {
        BunnyAudio.setMood('playground');
      }
    }

    startGame() {
      if (this.started) return;
      this.started = true;
      BunnyAudio.init();
      BunnyAudio.startMusic();
      this.resetState(true);
      this.beginIntroCinematic();
    }

    replayIntro() {
      const hadProgress =
        this.started &&
        this.state &&
        this.state.mode !== 'intro' &&
        (this.state.flags.bunnyCloned ||
          this.state.inventory.length > 0 ||
          this.state.room !== 'playground');
      const snapshot = hadProgress ? JSON.parse(JSON.stringify(this.state)) : null;

      this.started = true;
      BunnyAudio.init();
      BunnyAudio.startMusic();
      this.resetState(true);
      this.savedStateBeforeReplay = snapshot;
      this.beginIntroCinematic();
    }

    finishIntroPlayback() {
      if (this.savedStateBeforeReplay) {
        const restored = this.savedStateBeforeReplay;
        this.savedStateBeforeReplay = null;
        this.state = restored;
        if (this.state.mode !== 'victory') {
          this.state.mode = 'play';
        }
        const room = BunnyWorldData.getRoomData(this.state.room, this.state);
        BunnyAudio.setMood(room.mood);
        return true;
      }
      return false;
    }

    // ==================== INTRO CINEMATIC (IN-ENGINE 2D) ====================
    beginIntroCinematic() {
      const s = this.state;
      s.mode = 'intro';
      s.room = 'playground';
      s.player.x = 120;
      s.player.y = 372;
      s.player.targetX = 438;
      s.player.targetY = 368;
      s.player.facing = 1;
      s.bunny.visible = false;
      s.flags.eggCracked = false;
      s.intro = {
        step: 0,
        timer: 0,
        eggVisible: false,
        eggX: 386,
        eggY: 146,
        eggT: 0,
        eggRot: 0
      };
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.setMood('playground');
    }

    skipIntro() {
      if (this.finishIntroPlayback()) return;
      const s = this.state;
      s.mode = 'play';
      s.flags.eggCracked = true;
      s.intro.eggVisible = false;
      s.player.x = 450;
      s.player.y = 368;
      s.player.targetX = 450;
      s.player.targetY = 368;
      s.player.isWalking = false;
      s.bunny.visible = true;
      s.bunny.x = 512;
      s.bunny.y = 364;
      s.speechQueue = [];
      s.activeSpeech = null;
      this.queueSpeech('bunny', 'Mama!');
      this.queueSpeech('player', 'Alright little buddy, follow me right to my House!');
    }

    updateIntro(dt) {
      const s = this.state;
      const intro = s.intro;
      intro.timer += dt;
      this.updatePlayerMovement(dt);

      if (intro.step === 0) {
        if (!s.player.isWalking) {
          intro.step = 1;
          intro.timer = 0;
          this.queueSpeech('player', 'Ah, nothing beats a sunny afternoon at Palm Tree Playground!');
        }
      } else if (intro.step === 1) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.treeShake.palm_slide = 1.0;
          BunnyAudio.play('thump');
          intro.eggVisible = true;
          intro.eggX = 386;
          intro.eggY = 140;
          intro.step = 2;
          intro.timer = 0;
        }
      } else if (intro.step === 2) {
        intro.eggY = Math.min(176, 140 + intro.timer * 120);
        intro.eggRot = Math.sin(intro.timer * 24) * 0.25;
        if (intro.timer > 0.85) {
          intro.step = 3;
          intro.timer = 0;
          intro.eggT = 0;
          BunnyAudio.play('slide');
          s.player.facing = 1;
        }
      } else if (intro.step === 3) {
        intro.eggT = Math.min(1, intro.timer / 0.95);
        const t = intro.eggT;
        const p0 = { x: 386, y: 178 };
        const p1 = { x: 438, y: 188 };
        const p2 = { x: 452, y: 298 };
        const p3 = { x: 520, y: 318 };
        const u = 1 - t;
        intro.eggX = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
        intro.eggY = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
        intro.eggRot = t * Math.PI * 3.5;

        if (intro.eggT >= 1) {
          intro.eggVisible = false;
          s.flags.eggCracked = true;
          BunnyAudio.play('crack');
          this.spawnParticles(520, 318, 'shell', 16);
          s.bunny.visible = true;
          s.bunny.x = 520;
          s.bunny.y = 326;
          s.bunny.facing = -1;
          s.bunny.hopHeight = 22;
          intro.step = 4;
          intro.timer = 0;
        }
      } else if (intro.step === 4) {
        s.bunny.hopHeight = Math.max(0, 22 - intro.timer * 55);
        s.bunny.y = Math.min(362, 326 + intro.timer * 55);
        if (intro.timer > 0.7) {
          intro.step = 5;
          intro.timer = 0;
          BunnyAudio.play('mama');
          this.spawnParticles(s.bunny.x, s.bunny.y - 42, 'heart', 6);
          this.queueSpeech('bunny', 'Mama!');
          this.queueSpeech('player', 'Whoa!! Did a bunny just hatch out of an egg on the slide?!');
          this.queueSpeech('bunny', 'Mama! Mama!');
          this.queueSpeech('player', 'I was the first thing you saw, wasn\'t I? ...Okay fine, follow me back to my House on the right!');
        }
      } else if (intro.step === 5) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          if (!this.finishIntroPlayback()) {
            s.mode = 'play';
          }
        }
      }
    }

    // ==================== CLONING MACHINE CUTSCENE ====================
    startCloningCutscene() {
      const s = this.state;
      s.mode = 'clone_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.player.targetX = 365;
      s.player.targetY = 360;
      s.pendingAction = null;
      s.speechQueue = [];
      s.activeSpeech = null;
      this.queueSpeech('bunny', 'Ooh! Shiny glowing booth, Mama!');
    }

    updateCloneCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      this.updatePlayerMovement(dt);

      if (cs.step === 0) {
        const dx = 250 - s.bunny.x;
        const dy = 285 - s.bunny.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          s.bunny.x += (dx / dist) * 165 * dt;
          s.bunny.y += (dy / dist) * 165 * dt;
          s.bunny.facing = dx >= 0 ? 1 : -1;
          s.bunny.hopPhase += dt * 15;
          s.bunny.hopHeight = Math.abs(Math.sin(s.bunny.hopPhase)) * 22;
        } else {
          s.bunny.hopHeight = 0;
          s.player.facing = -1;
          cs.step = 1;
          cs.timer = 0;
          this.queueSpeech('player', 'WAIT! That\'s my homemade Cloning Machine—DON\'T PRESS THE BIG RED BUTTON!');
        }
      } else if (cs.step === 1) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          BunnyAudio.play('zap');
          s.clonerFlash = 0.85;
          this.spawnParticles(250, 210, 'magic', 26);
          s.flags.bunnyCloned = true;
          s.cloneBunny.x = 266;
          s.cloneBunny.y = 336;
          s.bunny.x = 225;
          s.bunny.y = 342;
          cs.step = 2;
          cs.timer = 0;
        }
      } else if (cs.step === 2) {
        s.bunny.x = Math.min(315, s.bunny.x + 110 * dt);
        s.bunny.y = Math.min(365, s.bunny.y + 40 * dt);
        s.cloneBunny.x = Math.min(435, s.cloneBunny.x + 150 * dt);
        s.cloneBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 24;
        if (cs.timer > 0.95) {
          cs.step = 3;
          cs.timer = 0;
          BunnyAudio.play('mama');
          this.queueSpeech('clone', 'MAMA!! *BZZZT!*');
          this.queueSpeech('bunny', 'Mama!');
          this.queueSpeech('player', 'Oh boy! It cloned itself! And the clone is super zappy!');
          this.queueSpeech('player', 'Time to make a potion! I need IRON, COAL, and LITTERED ELECTRONICS from the Cave...');
          this.queueSpeech('player', '...plus GLUE from getting a bunch of TREE SAP by hitting palm trees outside! Then PUSH them all together on my Workbench!');
        }
      } else if (cs.step === 3) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.mode = 'play';
        }
      }
    }

    // ==================== EVIL BUNNY TWIST CUTSCENE! ====================
    startEvilBunnyCutscene() {
      const s = this.state;
      this.removeItem('potion');
      s.flags.potionGiven = true;
      s.mode = 'evil_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.pendingAction = null;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('potion');
      this.queueSpeech('clone', 'Glug glug... Mmm, tastes like tree sap, coal, and... pure chaos?!');
    }

    updateEvilCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;

      if (cs.step === 0) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          // TRANSFORMATION INTO EVIL BUNNY!!
          cs.step = 1;
          cs.timer = 0;
          s.cloneBunny.isEvil = true;
          s.damageFlash = 0.5;
          BunnyAudio.play('evil');
          this.spawnParticles(s.cloneBunny.x, s.cloneBunny.y - 25, 'evil', 32);
          this.queueSpeech('clone', 'MWAHAHAHA!! YOUR POTION MADE ME EVIL!!');
          this.queueSpeech('player', 'UH OH!! That was a total mistake!! Wait—where are you going?!');
          this.queueSpeech('clone', 'TO MY SECRET CAVE DUNGEON!! MY WEREWOLVES, MONSTER PLANTS, AND BIG CAVE MONSTER WILL STOP YOU!!');
        }
      } else if (cs.step === 1) {
        s.cloneBunny.hopHeight = Math.abs(Math.sin(cs.timer * 15)) * 22;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          // Evil Bunny dashes out the front door toward the Cave!
          cs.step = 2;
          cs.timer = 0;
          BunnyAudio.play('zap');
        }
      } else if (cs.step === 2) {
        s.cloneBunny.x -= 420 * dt;
        s.cloneBunny.facing = -1;
        s.cloneBunny.hopHeight = Math.abs(Math.sin(cs.timer * 20)) * 26;
        if (s.cloneBunny.x < 45) {
          s.flags.evilBunnySpawned = true;
          BunnyAudio.play('door');
          cs.step = 3;
          cs.timer = 0;
          this.queueSpeech('player', 'Great... the bunny potion accidentally made the clone EVIL and it opened a Cave Dungeon!');
          this.queueSpeech('player', 'We\'ve got a big plan: 1. Keep mining in the Deep Cave for SHARP IRON, chop a Palm Tree for WOOD, spear the Cave Bat for BAT GOOP, and grab DUCT TAPE at Rocky\'s Shop to craft an IRON SWORD!');
          this.queueSpeech('player', '2. Use the Sword to mine DIAMONDS in the Deep Cave, sell them at Rocky\'s Shop for a KNIGHT SHIELD, then fight through the Cave Dungeon and defeat the BIG CAVE MONSTER!');
        }
      } else if (cs.step === 3) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.mode = 'play';
        }
      }
    }

    // ==================== GIANT ANGRY BUNNY POST-BOSS CUTSCENE ====================
    startGiantBunnyCutscene() {
      const s = this.state;
      s.flags.bossDefeated = true;
      s.dungeonCleared.dungeon_3 = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.mode = 'giant_bunny_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.player.targetX = 640;
      s.player.targetY = 365;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('enemy_die');
      this.spawnParticles(360, 290, 'magic', 36);
      this.queueSpeech('player', 'YES!! We defeated the Big Cave Monster!!');
      this.queueSpeech('player', 'Wait a minute... the Evil Bunny isn\'t even waiting on the throne?!');
    }

    updateGiantBunnyCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      this.updatePlayerMovement(dt);
      this.updateBunnyFollower(dt);

      if (cs.step === 0) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          // Thunderous stomping as the Evil Bunny arrives and grows GIANT & ANGRY!
          cs.step = 1;
          cs.timer = 0;
          s.player.facing = -1;
          s.giantBunny.visible = true;
          s.giantBunny.x = 120;
          s.giantBunny.y = 376;
          s.giantBunny.scale = 1.0;
          s.giantBunny.facing = 1;
          s.screenShake = 0.7;
          BunnyAudio.play('stomp');
          BunnyAudio.play('evil');
        }
      } else if (cs.step === 1) {
        // Stomp into the dungeon & swell up into a GIANT ANGRY BUNNY!
        s.giantBunny.x = Math.min(285, s.giantBunny.x + 115 * dt);
        s.giantBunny.scale = Math.min(2.65, 1.0 + cs.timer * 1.15);
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 9)) * 22;
        if (Math.random() < 0.35) {
          this.spawnParticles(s.giantBunny.x, s.giantBunny.y - 60, 'evil', 2);
        }
        if (cs.timer > 1.55) {
          cs.step = 2;
          cs.timer = 0;
          s.screenShake = 0.85;
          BunnyAudio.play('stomp');
          BunnyAudio.play('roar');
          this.queueSpeech('giant_bunny', 'MWAHAHAHA!! WELL, I\'M GOING TO MAKE ANOTHER BOSS INSIDE THE SLIDE!!');
          this.queueSpeech('giant_bunny', 'AND I CURSE YOUR SHIELD!! NOW YOU HAVE TO HOLD DOWN THE SHIELD BUTTON — IF YOU LET GO, YOUR SHIELD GOES BEHIND YOU!!');
        }
      } else if (cs.step === 2) {
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 7)) * 14;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          // Cast the Shield Curse & open the Slide Dungeon!
          cs.step = 3;
          cs.timer = 0;
          s.flags.shieldCursed = true;
          s.flags.slideDungeonOpen = true;
          s.player.blockToggle = false;
          BunnyAudio.play('curse');
          this.spawnParticles(s.player.x, s.player.y - 54, 'evil', 24);
          this.queueSpeech('player', 'WHOA!! My Shield snapped right behind my back!! I have to HOLD the Shield button now!');
          this.queueSpeech('player', 'Let\'s take the glowing Warp Portal back to Palm Tree Playground and jump into the new SLIDE DUNGEON!');
        }
      } else if (cs.step === 3) {
        // Giant Angry Bunny leaps off toward the Playground Slide!
        s.giantBunny.x -= 360 * dt;
        s.giantBunny.facing = -1;
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 28;
        if (s.giantBunny.x < -120) {
          s.giantBunny.visible = false;
        }
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.giantBunny.visible = false;
          s.mode = 'play';
        }
      }
    }

    // ==================== ACT 6: GIANT BUNNY SAVANNAH TAUNT CUTSCENE ====================
    startSavannahTauntCutscene() {
      const s = this.state;
      s.flags.slideBossDefeated = true;
      s.dungeonCleared.slide_4 = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.mode = 'savannah_taunt_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.player.targetX = 640;
      s.player.targetY = 365;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('enemy_die');
      this.spawnParticles(360, 290, 'magic', 36);
      this.queueSpeech('player', 'BOOM!! We defeated the Slide Boss!! That must be the end of the Evil Bunny\'s bosses...');
    }

    updateSavannahTauntCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      this.updatePlayerMovement(dt);
      this.updateBunnyFollower(dt);

      if (cs.step === 0) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 1;
          cs.timer = 0;
          s.player.facing = -1;
          s.giantBunny.visible = true;
          s.giantBunny.x = 120;
          s.giantBunny.y = 376;
          s.giantBunny.scale = 2.65;
          s.giantBunny.facing = 1;
          s.screenShake = 0.75;
          BunnyAudio.play('stomp');
          BunnyAudio.play('evil');
        }
      } else if (cs.step === 1) {
        s.giantBunny.x = Math.min(285, s.giantBunny.x + 150 * dt);
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 9)) * 22;
        if (Math.random() < 0.35) {
          this.spawnParticles(s.giantBunny.x, s.giantBunny.y - 60, 'evil', 2);
        }
        if (cs.timer > 1.25) {
          cs.step = 2;
          cs.timer = 0;
          s.screenShake = 0.85;
          BunnyAudio.play('stomp');
          BunnyAudio.play('roar');
          this.queueSpeech('giant_bunny', 'MWAHAHAHA!! NOT EVEN CLOSE!! I\'M GOING TO KEEP MAKING BOSSES UNTIL I RUN OUT OF IDEAS TO PUT THEM!!');
          this.queueSpeech('giant_bunny', 'THE NEXT ONE IS IN THE SAVANNAH!! GOOD LUCK EVEN FINDING THE SECRET DUNGEON IN THE SAVANNAH VILLAGE!!');
        }
      } else if (cs.step === 2) {
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 7)) * 14;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 3;
          cs.timer = 0;
          s.flags.savannahOpen = true;
          BunnyAudio.play('secret');
          this.spawnParticles(740, 232, 'magic', 24);
          this.queueSpeech('player', 'The Savannah?! Look — a golden Warp Portal to THE SAVANNAH just opened right here (and a Savannah Trail in Playground too)!');
          this.queueSpeech('player', 'Let\'s head to The Savannah, visit the Savannah Village, and find out how to unlock that secret dungeon!');
        }
      } else if (cs.step === 3) {
        s.giantBunny.x -= 380 * dt;
        s.giantBunny.facing = -1;
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 28;
        if (s.giantBunny.x < -120) s.giantBunny.visible = false;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.giantBunny.visible = false;
          s.mode = 'play';
        }
      }
    }

    // ==================== SAVANNAH VILLAGE BED SLEEP CUTSCENE ====================
    startSleepBedCutscene() {
      const s = this.state;
      s.mode = 'sleep_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.pendingAction = null;
      s.player.isWalking = false;
      s.player.x = 588;
      s.player.y = 336;
      s.player.targetX = 588;
      s.player.targetY = 336;
      s.hearts = s.maxHearts;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('sleep');
      this.queueSpeech('player', '*Yawn...* Climbing into the cozy Savannah Village bed for a quick nap...');
    }

    updateSleepBedCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;

      if (cs.step === 0) {
        if (!s.activeSpeech && s.speechQueue.length === 0 && cs.timer > 1.35) {
          cs.step = 1;
          cs.timer = 0;
          if (!s.flags.savannahSecretOpen) {
            s.flags.savannahSecretOpen = true;
            s.screenShake = 0.95;
            BunnyAudio.play('secret');
            this.spawnParticles(716, 336, 'dust', 28);
            this.spawnParticles(716, 330, 'magic', 20);
            this.queueSpeech('player', '*CLICK!! RUMBLE!!* WHOA!! Sleeping in the bed triggered a hidden switch!');
            this.queueSpeech('player', 'A SECRET OPENING just opened up right next to the hut — that\'s the entrance to the SAVANNAH DUNGEON!!');
          } else {
            BunnyAudio.play('heal');
            this.spawnParticles(588, 280, 'heart', 8);
            this.queueSpeech('player', 'Ahh! Best Savannah nap ever — back to full 5/5 hearts!');
          }
        }
      } else if (cs.step === 1) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.mode = 'play';
          s.player.x = 588;
          s.player.y = 342;
          s.player.targetX = 588;
          s.player.targetY = 342;
        }
      }
    }

    // ==================== ACT 7: EVIL BUNNY FOREST TAUNT CUTSCENE ====================
    startForestTauntCutscene() {
      const s = this.state;
      s.flags.savannahBossDefeated = true;
      s.dungeonCleared.savannah_3 = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.mode = 'forest_taunt_cutscene';
      s.cutscene = { step: 0, timer: 0 };
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.player.targetX = 640;
      s.player.targetY = 365;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('enemy_die');
      this.spawnParticles(360, 290, 'magic', 36);
      this.queueSpeech('player', 'YES!! We reflected his Slimeballs and defeated the Golden Savannah Lion Boss!! Surely the Evil Bunny is out of ideas now...');
    }

    updateForestTauntCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      this.updatePlayerMovement(dt);
      this.updateBunnyFollower(dt);

      if (cs.step === 0) {
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 1;
          cs.timer = 0;
          s.player.facing = -1;
          s.giantBunny.visible = true;
          s.giantBunny.x = 120;
          s.giantBunny.y = 376;
          s.giantBunny.scale = 2.65;
          s.giantBunny.facing = 1;
          s.screenShake = 0.75;
          BunnyAudio.play('stomp');
          BunnyAudio.play('evil');
        }
      } else if (cs.step === 1) {
        s.giantBunny.x = Math.min(285, s.giantBunny.x + 150 * dt);
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 9)) * 22;
        if (Math.random() < 0.35) this.spawnParticles(s.giantBunny.x, s.giantBunny.y - 60, 'evil', 2);
        if (cs.timer > 1.2) {
          cs.step = 2;
          cs.timer = 0;
          s.screenShake = 0.85;
          BunnyAudio.play('stomp');
          BunnyAudio.play('roar');
          this.queueSpeech('giant_bunny', 'MWAHAHAHA!! WAIT — I JUST THOUGHT OF ONE LAST BOSS IDEA!!');
          this.queueSpeech('giant_bunny', 'FOLLOW THE SIGN TO THE FOREST!! YOU\'LL NEVER BEAT MY APPLE TREE OR MY ROLLING POISON BOSS!!');
        }
      } else if (cs.step === 2) {
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 7)) * 14;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 3;
          cs.timer = 0;
          s.flags.forestOpen = true;
          BunnyAudio.play('secret');
          this.spawnParticles(740, 232, 'magic', 24);
          this.queueSpeech('player', 'An emerald Warp Portal to THE FOREST just opened right here (and the green "TO THE FOREST" sign is in Playground too)!');
        }
      } else if (cs.step === 3) {
        s.giantBunny.x -= 380 * dt;
        s.giantBunny.facing = -1;
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 28;
        if (s.giantBunny.x < -120) s.giantBunny.visible = false;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.giantBunny.visible = false;
          s.mode = 'play';
        }
      }
    }

    // ==================== WORKBENCH DUNGEON TAUNT CUTSCENE (AFTER ROLLING FOREST BOSS!) ====================
    startWorkbenchTauntCutscene() {
      const s = this.state;
      s.flags.forestBossDefeated = true;
      s.flags.workbenchDungeonOpen = true;
      s.dungeonCleared.forest_2 = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.playerWater = [];
      s.mode = 'workbench_taunt_cutscene';
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.cutscene = { step: 0, timer: 0 };
      s.speechQueue = [];
      s.activeSpeech = null;
      s.giantBunny = { visible: true, x: 240, y: 374, facing: 1, hopPhase: 0, hopHeight: 0, scale: 2.3 };
      s.screenShake = 0.55;
      BunnyAudio.play('evil');
      this.spawnParticles(240, 250, 'evil', 32);
      this.queueSpeech('player', 'BOOM!! All 5 waves cleared — the Rolling Forest Boss is defeated!!');
      this.queueSpeech('giant_bunny', 'WAHAHAHA!! NOT SO FAST! I HAVE ONE MORE GENIUS IDEA!!');
      this.queueSpeech('giant_bunny', 'I HID A SECRET DUNGEON RIGHT INSIDE YOUR OWN WORKBENCH — WITH SHORT BED BUGS AND A FLYING DRAGON!!');
      this.queueSpeech('player', 'INSIDE MY OWN WORKBENCH?! Let\'s use the glowing Warp Portal to head home and shrink inside!');
    }

    updateWorkbenchTauntCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      if (cs.step === 0) {
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 10)) * 22;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 1;
          cs.timer = 0;
          BunnyAudio.play('evil');
        }
      } else {
        s.giantBunny.x -= 360 * dt;
        s.giantBunny.facing = -1;
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 28;
        if (s.giantBunny.x < -120) s.giantBunny.visible = false;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.giantBunny.visible = false;
          s.mode = 'play';
        }
      }
    }

    // ==================== FINAL EVIL BUNNY LAIR TAUNT CUTSCENE (AFTER WORKBENCH DRAGON!) ====================
    startFinalLairTauntCutscene() {
      const s = this.state;
      s.flags.dragonBossDefeated = true;
      s.flags.finalLairOpen = true;
      s.dungeonCleared.wb_2 = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.playerWater = [];
      s.mode = 'final_lair_taunt_cutscene';
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.cutscene = { step: 0, timer: 0 };
      s.speechQueue = [];
      s.activeSpeech = null;
      s.giantBunny = { visible: true, x: 250, y: 374, facing: 1, hopPhase: 0, hopHeight: 0, scale: 2.3 };
      s.screenShake = 0.6;
      BunnyAudio.play('evil');
      this.spawnParticles(250, 250, 'evil', 36);
      this.queueSpeech('player', 'BOOM!! The Flying Workbench Dragon is defeated!!');
      this.queueSpeech('giant_bunny', 'GRRR!! YOU BEAT MY DRAGON TOO?! FINE!! I\'M ALL OUT OF BOSSES — SO COME FIGHT ME YOURSELF!!');
      this.queueSpeech('giant_bunny', 'I UNLOCKED MY FINAL SECRET LAIR RIGHT BELOW THE BED IN THE SAVANNAH VILLAGE!! NO OTHER ROOMS — STRAIGHT TO ME!!');
      this.queueSpeech('player', 'Below the Savannah Village bed?! Let\'s take the crimson Warp Portal and end this once and for all!');
    }

    updateFinalLairTauntCutscene(dt) {
      const s = this.state;
      const cs = s.cutscene;
      cs.timer += dt;
      if (cs.step === 0) {
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 10)) * 22;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          cs.step = 1;
          cs.timer = 0;
          BunnyAudio.play('evil');
        }
      } else {
        s.giantBunny.x -= 360 * dt;
        s.giantBunny.facing = -1;
        s.giantBunny.hopHeight = Math.abs(Math.sin(cs.timer * 14)) * 28;
        if (s.giantBunny.x < -120) s.giantBunny.visible = false;
        if (!s.activeSpeech && s.speechQueue.length === 0) {
          s.giantBunny.visible = false;
          s.mode = 'play';
        }
      }
    }

    // ==================== GRAND VICTORY (ALL 6 DUNGEONS + EVIL BUNNY DEFEATED!) ====================
    startGrandVictoryCutscene() {
      const s = this.state;
      s.flags.evilBunnyDefeated = true;
      s.flags.dragonBossDefeated = true;
      s.flags.forestBossDefeated = true;
      s.flags.shieldCursed = false;
      s.dungeonCleared.evil_bunny_lair = true;
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.playerWater = [];
      s.cloneBunny.isEvil = false;
      s.cloneBunny.x = 460;
      s.cloneBunny.y = 352;
      s.mode = 'victory';
      s.pendingAction = null;
      s.player.pendingEnemy = null;
      s.speechQueue = [];
      s.activeSpeech = null;
      BunnyAudio.play('victory');
      this.spawnParticles(460, 260, 'magic', 60);
      this.spawnParticles(460, 280, 'heart', 26);
      this.queueSpeech('player', 'BOOM!! WE DEFEATED THE EVIL BUNNY HIMSELF AND BROKE THE SHIELD CURSE FOREVER!!');
      this.queueSpeech('clone', '*POOF!* I shrank back to normal!! Okay, for REAL this time — you beat me fair and square! Sorry, Mama!!');
      this.queueSpeech('bunny', 'Mama!! Yay!!');
      this.queueSpeech('player', 'ALL SIX dungeons conquered — Cave, Slide, Savannah, Forest, Workbench, AND the Final Secret Lair below the bed!!');

      s.confetti = [];
      const colors = ['#ff6b9d', '#ffd166', '#00f5d4', '#9b5de5', '#80ed99'];
      for (let i = 0; i < 80; i++) {
        s.confetti.push({
          x: Math.random() * CANVAS_W,
          y: -Math.random() * 260,
          vy: 45 + Math.random() * 75,
          vx: (Math.random() - 0.5) * 40,
          rot: Math.random() * Math.PI * 2,
          color: colors[i % colors.length],
          size: 5 + Math.random() * 5
        });
      }
    }

    collectWaterGunPickup() {
      const s = this.state;
      if (!s.waterGunPickup) return;
      const wx = s.waterGunPickup.x;
      const wy = s.waterGunPickup.y;
      s.waterGunPickup = null;
      this.addItem('water_gun');
      BunnyAudio.play('pickup');
      BunnyAudio.play('water');
      this.spawnParticles(wx, wy, 'magic', 22);
      this.queueSpeech('player', 'AWESOME!! Picked up the WATER GUN dropped by the Bed Bugs!! Press G (or click 🔫 WATER GUN) to squirt the Flying Dragon and FREEZE him, then hit him ONCE with a Dart (R)!');
    }

    collectBowPickup() {
      const s = this.state;
      if (!s.bowPickup) return;
      const bx = s.bowPickup.x;
      const by = s.bowPickup.y;
      s.bowPickup = null;
      this.addItem('bow');
      BunnyAudio.play('pickup');
      BunnyAudio.play('potion');
      this.spawnParticles(bx, by, 'magic', 20);
      this.queueSpeech('player', 'AWESOME!! Picked up the BOW & ARROWS dropped by the Mini Spiders! Press E (or click 🏹 SHOOT) to shoot arrows!');
    }

    collectReflectShieldPickup() {
      const s = this.state;
      if (!s.reflectShieldPickup) return;
      const rx = s.reflectShieldPickup.x;
      const ry = s.reflectShieldPickup.y;
      s.reflectShieldPickup = null;
      this.addItem('reflect_shield');
      BunnyAudio.play('reflect');
      BunnyAudio.play('potion');
      this.spawnParticles(rx, ry, 'magic', 26);
      this.queueSpeech('player', 'AWESOME!! Grabbed the REFLECT SHIELD that fell from the ceiling!! Now HOLD Shield to bounce the Final Boss\'s Slimeballs right back at him and FREEZE him!');
    }

    // ==================== DUNGEON SPAWNING & COMBAT ====================
    spawnDungeonRoom(roomId) {
      const s = this.state;
      s.dungeonEnemies = [];
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.playerWater = [];
      s.heartPickups = [];
      s.bowPickup = null;
      s.reflectShieldPickup = null;
      s.waterGunPickup = null;
      s.particles = [];

      if (roomId === 'wb_1' && s.dungeonCleared.wb_1 && !s.inventory.includes('water_gun')) {
        s.waterGunPickup = { x: 460, y: 348 };
        return;
      }
      if (roomId === 'dungeon_spider' && s.dungeonCleared.dungeon_spider && !s.inventory.includes('bow')) {
        s.bowPickup = { x: 420, y: 356 };
        return;
      }
      if (roomId === 'savannah_fox' && s.dungeonCleared.savannah_fox && !s.inventory.includes('reflect_shield')) {
        s.reflectShieldPickup = { x: 460, y: 344, targetY: 344, vy: 0, falling: false };
        return;
      }

      if (s.dungeonCleared[roomId]) return;

      if (roomId === 'dungeon_1') {
        s.dungeonEnemies = [
          {
            id: 'plant_1', type: 'plant', name: 'Snapping Plant',
            x: 260, y: 342, hp: 3, maxHp: 3, facing: 1,
            state: 'idle', timer: 1.9, hitFlash: 0, stunTimer: 0
          },
          {
            id: 'plant_2', type: 'plant', name: 'Snapping Plant',
            x: 520, y: 356, hp: 3, maxHp: 3, facing: 1,
            state: 'idle', timer: 2.6, hitFlash: 0, stunTimer: 0
          }
        ];
        this.queueSpeech('player', 'Snapping monster plants!! Click enemies (or Space/F) to SLASH with my Sword, and hold Right-Click (or Shift/B) to BLOCK with my Shield!');
      } else if (roomId === 'dungeon_2') {
        s.dungeonEnemies = [
          {
            id: 'wolf_1', type: 'werewolf', name: 'Dungeon Werewolf',
            x: 280, y: 336, hp: 4, maxHp: 4, facing: 1,
            state: 'chase', timer: 1.2, hitFlash: 0, stunTimer: 0, speed: 92
          },
          {
            id: 'wolf_2', type: 'werewolf', name: 'Dungeon Werewolf',
            x: 470, y: 378, hp: 4, maxHp: 4, facing: 1,
            state: 'chase', timer: 1.8, hitFlash: 0, stunTimer: 0, speed: 84
          },
          {
            id: 'plant_3', type: 'plant', name: 'Snapping Plant',
            x: 195, y: 370, hp: 3, maxHp: 3, facing: 1,
            state: 'idle', timer: 1.5, hitFlash: 0, stunTimer: 0
          }
        ];
        this.queueSpeech('player', 'WHOA! Werewolves AND a monster plant! Raise the Knight Shield when they telegraph "!" and counter-slash!');
      } else if (roomId === 'dungeon_spider') {
        s.dungeonEnemies = [
          {
            id: 'spider_1', type: 'spider', name: 'Mini Spider',
            x: 220, y: 332, hp: 2, maxHp: 2, facing: 1,
            state: 'chase', timer: 1.1, hitFlash: 0, stunTimer: 0, speed: 122
          },
          {
            id: 'spider_2', type: 'spider', name: 'Mini Spider',
            x: 340, y: 382, hp: 2, maxHp: 2, facing: 1,
            state: 'chase', timer: 1.5, hitFlash: 0, stunTimer: 0, speed: 118
          },
          {
            id: 'spider_3', type: 'spider', name: 'Mini Spider',
            x: 480, y: 330, hp: 2, maxHp: 2, facing: 1,
            state: 'chase', timer: 1.8, hitFlash: 0, stunTimer: 0, speed: 126
          },
          {
            id: 'spider_4', type: 'spider', name: 'Mini Spider',
            x: 560, y: 378, hp: 2, maxHp: 2, facing: 1,
            state: 'chase', timer: 2.1, hitFlash: 0, stunTimer: 0, speed: 114
          }
        ];
        BunnyAudio.play('spider');
        this.queueSpeech('player', 'EEK! A nest of Mini Spiders! Defeat them all to see what loot they drop!');
      } else if (roomId === 'dungeon_3') {
        s.dungeonEnemies = [
          {
            id: 'cave_monster', type: 'boss', name: 'Big Cave Monster',
            x: 300, y: 358, hp: 6, maxHp: 6, facing: 1,
            state: 'chase', timer: 1.5, hitFlash: 0, stunTimer: 0,
            frozenTimer: 0, frozenHitsLeft: 0, speed: 82
          }
        ];
        BunnyAudio.play('roar');
        this.queueSpeech('player', 'THE BIG CAVE MONSTER!! And the throne is empty?! Watch out — his attacks smash RIGHT THROUGH my Shield, so I have to DODGE!');
        this.queueSpeech('player', 'Shoot him with an ARROW (press E or click 🏹 SHOOT) to freeze him in fear, then strike him 2 TIMES with my Sword before he unfreezes!');
      } else if (roomId === 'slide_1') {
        s.dungeonEnemies = [
          { id: 'zombie_1', type: 'zombie', name: 'Slide Zombie', x: 240, y: 332, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.2, hitFlash: 0, stunTimer: 0, speed: 62 },
          { id: 'zombie_2', type: 'zombie', name: 'Slide Zombie', x: 400, y: 378, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.7, hitFlash: 0, stunTimer: 0, speed: 58 },
          { id: 'zombie_3', type: 'zombie', name: 'Slide Zombie', x: 540, y: 344, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 2.1, hitFlash: 0, stunTimer: 0, speed: 65 }
        ];
        BunnyAudio.play('zombie');
        this.queueSpeech('player', 'ZOMBIES inside the Playground Slide!! Remember: HOLD DOWN the Shield button (Right-Click / Shift / 🛡 HOLD BLOCK) to block — let go and it snaps behind my back!');
      } else if (roomId === 'slide_2') {
        s.dungeonEnemies = [
          { id: 'skel_1', type: 'skeleton', name: 'Slide Skeleton', x: 230, y: 336, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.3, hitFlash: 0, stunTimer: 0, speed: 78 },
          { id: 'skel_2', type: 'skeleton', name: 'Slide Skeleton', x: 410, y: 380, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.8, hitFlash: 0, stunTimer: 0, speed: 74 },
          { id: 'skel_3', type: 'skeleton', name: 'Slide Skeleton', x: 540, y: 332, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 2.2, hitFlash: 0, stunTimer: 0, speed: 80 }
        ];
        BunnyAudio.play('skeleton');
        this.queueSpeech('player', 'SKELETONS!! Hold down the Shield button to block their spinning bones!');
      } else if (roomId === 'slide_3') {
        s.dungeonEnemies = [
          { id: 'slime_1', type: 'slime', name: 'Mini Slime Boss', x: 240, y: 342, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.3, hitFlash: 0, stunTimer: 0, speed: 88 },
          { id: 'slime_2', type: 'slime', name: 'Mini Slime Boss', x: 420, y: 376, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.8, hitFlash: 0, stunTimer: 0, speed: 84 },
          { id: 'slime_3', type: 'slime', name: 'Mini Slime Boss', x: 550, y: 334, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 2.2, hitFlash: 0, stunTimer: 0, speed: 92 }
        ];
        BunnyAudio.play('slime');
        this.queueSpeech('player', 'Whoa, crowned MINI SLIME BOSSES!! Defeat them all to reveal the Treasure Chest!');
      } else if (roomId === 'slide_4') {
        s.dungeonEnemies = [
          {
            id: 'slide_boss', type: 'slide_boss', name: 'The Slide Boss',
            x: 290, y: 358, hp: 8, maxHp: 8, facing: 1,
            state: 'chase', timer: 1.5, hitFlash: 0, stunTimer: 0,
            dartStunTimer: 0, dartHitsLeft: 0, speed: 82
          }
        ];
        BunnyAudio.play('roar');
        this.queueSpeech('player', 'IT\'S THE SLIDE BOSS!! HOLD DOWN my Shield button to block his attacks (don\'t let go!), throw a DART (R or 🎯 DART), then strike him with my Sword!');
      } else if (roomId === 'savannah_1') {
        s.dungeonEnemies = [
          { id: 'hyena_1', type: 'hyena', name: 'Savannah Hyena', x: 240, y: 334, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.1, hitFlash: 0, stunTimer: 0, speed: 108 },
          { id: 'hyena_2', type: 'hyena', name: 'Savannah Hyena', x: 410, y: 378, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.6, hitFlash: 0, stunTimer: 0, speed: 102 },
          { id: 'hyena_3', type: 'hyena', name: 'Savannah Hyena', x: 550, y: 340, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 2.0, hitFlash: 0, stunTimer: 0, speed: 112 }
        ];
        BunnyAudio.play('hyena');
        this.queueSpeech('player', 'Prowling SAVANNAH HYENAS in the secret temple!! Hold Shield to block their pounces and slash back!');
      } else if (roomId === 'savannah_2') {
        s.dungeonEnemies = [
          { id: 'scorp_1', type: 'scorpion', name: 'Giant Scorpion', x: 230, y: 336, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.2, hitFlash: 0, stunTimer: 0, speed: 84 },
          { id: 'scorp_2', type: 'scorpion', name: 'Giant Scorpion', x: 415, y: 380, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 1.7, hitFlash: 0, stunTimer: 0, speed: 80 },
          { id: 'scorp_3', type: 'scorpion', name: 'Giant Scorpion', x: 545, y: 334, hp: 4, maxHp: 4, facing: 1, state: 'chase', timer: 2.1, hitFlash: 0, stunTimer: 0, speed: 86 }
        ];
        BunnyAudio.play('scorpion');
        this.queueSpeech('player', 'GIANT DESERT SCORPIONS!! Hold down Shield to block their glowing venom darts!');
      } else if (roomId === 'savannah_fox') {
        s.dungeonEnemies = [
          { id: 'fox_1', type: 'arctic_fox', name: 'Arctic Fox', x: 230, y: 332, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 0.9, hitFlash: 0, stunTimer: 0, speed: 126 },
          { id: 'fox_2', type: 'arctic_fox', name: 'Arctic Fox', x: 410, y: 378, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.3, hitFlash: 0, stunTimer: 0, speed: 120 },
          { id: 'fox_3', type: 'arctic_fox', name: 'Arctic Fox', x: 560, y: 336, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.7, hitFlash: 0, stunTimer: 0, speed: 130 }
        ];
        BunnyAudio.play('fox');
        this.queueSpeech('player', 'Brrr! Snowy ARCTIC FOXES in a frozen chamber!! Defeat them all — something shiny is stuck up in the ceiling!');
      } else if (roomId === 'savannah_3') {
        s.dungeonEnemies = [
          {
            id: 'savannah_boss', type: 'savannah_boss', name: 'Golden Savannah Lion Boss',
            x: 285, y: 360, hp: 12, maxHp: 12, facing: 1,
            state: 'chase', timer: 0.9, hitFlash: 0, stunTimer: 0,
            frozenTimer: 0, frozenHitsLeft: 0, rangedSlime: false, speed: 78
          }
        ];
        BunnyAudio.play('roar');
        this.queueSpeech('player', 'THE FINAL SAVANNAH BOSS!! Hold down your REFLECT SHIELD to bounce his SLIMEBALL attacks right back at him to FREEZE him, then slash him with your Sword — you\'ll have to do this a bunch!');
      } else if (roomId === 'forest_1') {
        s.dungeonEnemies = [
          {
            id: 'apple_tree', type: 'apple_tree', name: 'Apple-Launching Tree',
            x: 310, y: 356, hp: 14, maxHp: 14, facing: 1,
            state: 'idle', timer: 1.25, hitFlash: 0, stunTimer: 0
          }
        ];
        BunnyAudio.play('roar');
        this.queueSpeech('player', 'WHOA!! A Giant Apple-Launching Tree!! Careful — my Shield DOES NOT block flying Apples! Dodge the apples and stab him a LOT with my Sword!');
      } else if (roomId === 'forest_2') {
        s.dungeonEnemies = [
          {
            id: 'forest_boss', type: 'forest_boss', name: 'Rolling Forest Boss',
            x: 245, y: 348, hp: 5, maxHp: 5, facing: 1,
            state: 'rolling', orbitAngle: Math.PI, orbitSpeed: 2.35,
            timer: 0.6, hitFlash: 0, stunTimer: 0
          }
        ];
        BunnyAudio.play('roar');
        this.queueSpeech('player', 'THE ROLLING FOREST BOSS!! Stay out of the POISON AREA in the middle and dodge into the CORNERS while he rolls!');
        this.queueSpeech('player', 'Hit him with the BOOMERANG (press T or click 🪃 BOOMERANG) to stop his roll — he\'ll climb to the ceiling and spit Mini Bosses! Go through this 5 TIMES to win!');
      } else if (roomId === 'wb_1') {
        s.dungeonEnemies = [
          { id: 'bb_1', type: 'bedbug', name: 'Short Bed Bug', x: 210, y: 326, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 0.7, hitFlash: 0, stunTimer: 0, speed: 112 },
          { id: 'bb_2', type: 'bedbug', name: 'Short Bed Bug', x: 350, y: 382, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.0, hitFlash: 0, stunTimer: 0, speed: 118 },
          { id: 'bb_3', type: 'bedbug', name: 'Short Bed Bug', x: 495, y: 332, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.3, hitFlash: 0, stunTimer: 0, speed: 110 },
          { id: 'bb_4', type: 'bedbug', name: 'Short Bed Bug', x: 615, y: 386, hp: 3, maxHp: 3, facing: 1, state: 'chase', timer: 1.6, hitFlash: 0, stunTimer: 0, speed: 116 }
        ];
        BunnyAudio.play('bedbug');
        this.queueSpeech('player', 'YIKES!! BED BUGS inside my Workbench!! Careful — they\'re SO SHORT they can scurry right through my Shield! Dodge and slash them to grab what they drop!');
      } else if (roomId === 'wb_2') {
        s.dungeonEnemies = [
          {
            id: 'dragon_boss', type: 'dragon_boss', name: 'Workbench Flying Dragon Boss',
            x: 240, y: 205, hp: 6, maxHp: 6, facing: 1,
            state: 'circle', circleAngle: Math.PI, swoopTimer: 4.0, fireTimer: 1.6,
            timer: 0.8, hitFlash: 0, stunTimer: 0, frozenTimer: 0, frozenHitsLeft: 0
          }
        ];
        BunnyAudio.play('dragon');
        this.queueSpeech('player', 'WHOA!! A FLYING DRAGON BOSS inside my Workbench!! He flies around in a circle AND swoops into the middle!');
        this.queueSpeech('player', 'Squirt him with my WATER GUN (press G or click 🔫 WATER GUN) to FREEZE him, then hit him with a DART (R) — I can only hit him ONE time before he defreezes!');
      } else if (roomId === 'evil_bunny_lair') {
        s.dungeonEnemies = [
          {
            id: 'evil_bunny_boss', type: 'evil_bunny_boss', name: 'Killer Bunny Boss',
            // Starts NOT in the middle — right in front of the Second Pad!
            x: 480, y: 256, hp: 10, maxHp: 10, facing: -1,
            state: 'patrol', cornerIdx: 0, timer: 0,
            hopY: 0, fireActive: true, fireAngle: Math.PI, fireRange: 115, fireSpread: 30,
            cornerSweep: false, onFarSide: false, lockAngle: 0,
            hitFlash: 0, stunTimer: 0, speed: 195
          }
        ];
        BunnyAudio.play('evil');
        this.queueSpeech('player', 'THE KILLER BUNNY BOSS!! He\'s standing right in front of the second pad, breathing FIRE while running around the corners!');
        this.queueSpeech('player', 'Watch out when he rounds the right corner in front of you — his fire will hit the second pad! Wait until he\'s on the OTHER SIDE, get in the MIDDLE, SLASH him with your Sword, and GET OUT OF THE WAY when he notices you! Do that 10 TIMES!');
      }

      // At NIGHTTIME, monsters & bosses sneak into your house and use the Cloner 3000 to duplicate themselves!
      this.syncNightClones(true);
    }

    createNightCloneFor(e) {
      const clone = Object.assign({}, e, {
        id: `${e.id}_night_clone`,
        name: `${e.name} (Night Clone)`,
        isNightClone: true,
        cloneOfId: e.id,
        hitFlash: 0.25,
        stunTimer: 0
      });

      if (e.type === 'evil_bunny_boss') {
        const corners = [
          { x: 245, y: 256 },
          { x: 245, y: 164 },
          { x: 715, y: 164 },
          { x: 715, y: 256 },
          { x: 480, y: 256 }
        ];
        clone.cornerIdx = ((e.cornerIdx || 0) + 2) % corners.length;
        clone.x = corners[clone.cornerIdx].x;
        clone.y = corners[clone.cornerIdx].y;
        clone.state = 'patrol';
        clone.timer = 0;
        clone.fireActive = true;
      } else if (e.type === 'dragon_boss') {
        clone.circleAngle = (e.circleAngle || 0) + Math.PI;
        clone.x = 480 + Math.cos(clone.circleAngle) * 240;
        clone.y = 210 + Math.sin(clone.circleAngle) * 42;
        clone.state = 'circle';
        clone.swoopTimer = (e.swoopTimer || 4.0) + 2.2;
        clone.fireTimer = (e.fireTimer || 1.6) + 0.9;
        clone.frozenTimer = 0;
        clone.frozenHitsLeft = 0;
      } else if (e.type === 'forest_boss') {
        clone.orbitAngle = (e.orbitAngle || Math.PI) + Math.PI;
        clone.x = 480 + Math.cos(clone.orbitAngle) * 240;
        clone.y = 335 + Math.sin(clone.orbitAngle) * 48;
        clone.state = 'rolling';
        clone.timer = 0.8;
      } else if (e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'apple_tree') {
        clone.x = e.x < 460 ? Math.min(700, e.x + 135) : Math.max(190, e.x - 135);
        clone.y = Math.max(306, Math.min(386, e.y + (e.y > 350 ? -24 : 24)));
        clone.state = e.type === 'apple_tree' ? 'idle' : 'chase';
        clone.timer = (e.timer || 1.2) + 0.75;
        clone.frozenTimer = 0;
        clone.frozenHitsLeft = 0;
        clone.dartStunTimer = 0;
        clone.dartHitsLeft = 0;
      } else {
        clone.x = Math.max(150, Math.min(740, e.x + (e.x < 460 ? 64 : -64)));
        clone.y = Math.max(304, Math.min(392, e.y + (e.y > 348 ? -22 : 22)));
        clone.state = e.type === 'plant' ? 'idle' : 'chase';
        clone.timer = (e.timer || 1.0) + 0.55;
      }
      return clone;
    }

    syncNightClones(justSpawnedRoom) {
      const s = this.state;
      if (!BunnyWorldData.isDungeonRoom(s.room) || s.mode !== 'play') return;
      if (!BunnyArt.getDayNightInfo) return;
      const dn = BunnyArt.getDayNightInfo(s.dayNightTime);

      if (dn.isNight) {
        let spawnedAny = false;
        const originals = s.dungeonEnemies.filter((e) => !e.isNightClone && e.type !== 'forest_mini');
        for (const orig of originals) {
          if (orig.nightCloneDefeated) continue;
          const alreadyHasClone = s.dungeonEnemies.some((c) => c.isNightClone && c.cloneOfId === orig.id);
          if (alreadyHasClone) continue;
          const clone = this.createNightCloneFor(orig);
          s.dungeonEnemies.push(clone);
          this.spawnParticles(clone.x, clone.y - 46, 'spark', 14);
          this.spawnParticles(clone.x, clone.y - 46, 'magic', 12);
          spawnedAny = true;
        }
        if (spawnedAny) {
          if (!justSpawnedRoom) {
            BunnyAudio.play('zap');
            s.screenShake = Math.max(s.screenShake, 0.25);
          }
          if (!s.flags.nightCloneExplained) {
            s.flags.nightCloneExplained = true;
            this.queueSpeech('player', 'WHOA!! It\'s NIGHTTIME — the monsters snuck into my house and used the CLONER 3000 to duplicate themselves! Wait for DAYTIME and the clones will vanish — or battle BOTH!!');
          }
        }
      } else {
        // Daytime: clear nightCloneDefeated flags and vanish all Night Clones!
        for (const e of s.dungeonEnemies) {
          if (!e.isNightClone && e.nightCloneDefeated) e.nightCloneDefeated = false;
        }
        let vanishedAny = false;
        let lastX = 480;
        let lastY = 344;
        for (let i = s.dungeonEnemies.length - 1; i >= 0; i--) {
          const e = s.dungeonEnemies[i];
          if (e.isNightClone) {
            lastX = Math.max(150, Math.min(780, e.x));
            lastY = Math.max(310, Math.min(378, e.y - 10));
            this.spawnParticles(e.x, e.y - 46, 'magic', 20);
            this.spawnParticles(e.x, e.y - 46, 'spark', 12);
            s.dungeonEnemies.splice(i, 1);
            vanishedAny = true;
          }
        }
        if (vanishedAny) {
          BunnyAudio.play('magic');
          if (!s.flags.dayCloneVanishExplained) {
            s.flags.dayCloneVanishExplained = true;
            this.queueSpeech('player', 'YES!! Daytime is back — the Cloner 3000 Night Clones vanished into thin air!');
          }
          if (s.dungeonEnemies.length === 0) {
            this.completeDungeonRoom(lastX, lastY);
          }
        }
      }
    }

    markNightCloneDefeated(e) {
      if (!e || !e.isNightClone || !e.cloneOfId) return;
      const orig = this.state.dungeonEnemies.find((en) => en.id === e.cloneOfId);
      if (orig) orig.nightCloneDefeated = true;
    }

    completeDungeonRoom(dropX, dropY) {
      const s = this.state;
      if (s.dungeonEnemies.length > 0) return;
      if (s.room === 'dungeon_3') {
        this.startGiantBunnyCutscene();
        return;
      }
      if (s.room === 'slide_4') {
        this.startSavannahTauntCutscene();
        return;
      }
      if (s.room === 'savannah_3') {
        this.startForestTauntCutscene();
        return;
      }
      if (s.room === 'forest_2') {
        this.startWorkbenchTauntCutscene();
        return;
      }
      if (s.room === 'wb_2') {
        this.startFinalLairTauntCutscene();
        return;
      }
      if (s.room === 'evil_bunny_lair') {
        this.startGrandVictoryCutscene();
        return;
      }

      s.dungeonCleared[s.room] = true;
      BunnyAudio.play('potion');
      if (s.room === 'dungeon_spider' && !s.inventory.includes('bow')) {
        s.bowPickup = { x: dropX, y: dropY };
        this.queueSpeech('player', 'WOOHOO!! The Mini Spiders dropped a BOW & ARROWS!! Grab it before entering the Boss Lair!');
      } else if (s.room === 'savannah_fox' && !s.inventory.includes('reflect_shield')) {
        s.reflectShieldPickup = { x: 460, y: 16, targetY: 344, vy: 430, falling: true };
        s.screenShake = 0.4;
        BunnyAudio.play('secret');
        this.spawnParticles(460, 24, 'spark', 18);
        this.queueSpeech('player', 'WHOA!! A gleaming REFLECT SHIELD just broke loose and FELL FROM THE CEILING!! Pick it up before entering the Final Boss Sanctum!');
      } else if (s.room === 'forest_1') {
        this.addItem('boomerang');
        BunnyAudio.play('pickup');
        BunnyAudio.play('boomerang');
        this.queueSpeech('player', 'WOOHOO!! Defeated the Apple-Launching Tree — a FOREST BOOMERANG just appeared right in my inventory!! Press T (or click 🪃 BOOMERANG) to throw it — head left to the Boss Room!');
      } else if (s.room === 'wb_1' && !s.inventory.includes('water_gun')) {
        s.waterGunPickup = { x: dropX, y: dropY };
        BunnyAudio.play('water');
        this.spawnParticles(dropX, dropY, 'magic', 22);
        this.queueSpeech('player', 'WOOHOO!! All Bed Bugs defeated — they dropped a pressurized WATER GUN!! Pick it up before entering the Flying Dragon Boss Lair!');
      } else if (s.room === 'slide_3') {
        BunnyAudio.play('chest');
        this.queueSpeech('player', 'AWESOME!! All Mini Slime Bosses defeated! A golden TREASURE CHEST appeared — OPEN it to get the Slide Darts!');
      } else {
        this.queueSpeech('player', 'AWESOME!! Room cleared! The gate on the left unlocked!');
      }
    }

    shootWaterGun() {
      const s = this.state;
      const p = s.player;
      if (!s.inventory.includes('water_gun') || p.waterCooldown > 0 || s.mode !== 'play') return;

      p.waterCooldown = 0.36;
      p.actionAnim = 0.7;
      BunnyAudio.play('water');

      let vx = p.facing * 520;
      let vy = -120;
      if (s.dungeonEnemies.length > 0) {
        const dragons = s.dungeonEnemies.filter((en) => en.type === 'dragon_boss');
        const pool = dragons.length > 0
          ? (dragons.some((d) => !(d.frozenTimer > 0)) ? dragons.filter((d) => !(d.frozenTimer > 0)) : dragons)
          : s.dungeonEnemies;
        let best = pool[0];
        let bestD = Infinity;
        for (const e of pool) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) { bestD = d; best = e; }
        }
        const tx = best.x;
        const ty = best.type === 'dragon_boss' ? best.y - 68 : best.type === 'bedbug' ? best.y - 16 : best.y - 48;
        const sx = p.x + (tx >= p.x ? 22 : -22);
        const sy = p.y - 58;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.max(1, Math.hypot(dx, dy));
        p.facing = dx >= 0 ? 1 : -1;
        vx = (dx / d) * 680;
        vy = (dy / d) * 680;
      }

      s.playerWater.push({
        x: p.x + p.facing * 24,
        y: p.y - 58,
        vx,
        vy,
        life: 1.9
      });
    }

    throwBoomerang() {
      const s = this.state;
      const p = s.player;
      if (!s.inventory.includes('boomerang') || p.boomerangCooldown > 0 || s.mode !== 'play') return;

      p.boomerangCooldown = 0.55;
      p.actionAnim = 0.7;
      BunnyAudio.play('boomerang');

      let vx = p.facing * 450;
      let vy = 0;
      if (s.dungeonEnemies.length > 0) {
        const rollingBosses = s.dungeonEnemies.filter((en) => en.type === 'forest_boss' && en.state === 'rolling');
        const pool = rollingBosses.length > 0 ? rollingBosses : s.dungeonEnemies;
        let best = pool[0];
        let bestD = Infinity;
        for (const e of pool) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) { bestD = d; best = e; }
        }
        const tx = best.x;
        const ty = best.type === 'forest_boss' ? best.y - 48 : best.type === 'apple_tree' ? best.y - 80 : best.y - 36;
        const sx = p.x + (tx >= p.x ? 22 : -22);
        const sy = p.y - 54;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.max(1, Math.hypot(dx, dy));
        p.facing = dx >= 0 ? 1 : -1;
        vx = (dx / d) * 460;
        vy = (dy / d) * 460;
      }

      s.playerBoomerangs.push({
        x: p.x + p.facing * 24,
        y: p.y - 54,
        vx,
        vy,
        elapsed: 0,
        returning: false,
        life: 2.2
      });
    }

    throwDart() {
      const s = this.state;
      const p = s.player;
      if (!s.inventory.includes('dart') || p.dartCooldown > 0 || s.mode !== 'play') return;

      p.dartCooldown = 0.42;
      p.actionAnim = 0.7;
      BunnyAudio.play('dart');

      let vx = p.facing * 460;
      let vy = 0;
      if (s.dungeonEnemies.length > 0) {
        const frozenDragons = s.dungeonEnemies.filter((en) => en.type === 'dragon_boss' && en.frozenTimer > 0);
        const pool = frozenDragons.length > 0 ? frozenDragons : s.dungeonEnemies;
        let best = pool[0];
        let bestD = Infinity;
        for (const e of pool) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        const tx = best.x;
        const ty = best.type === 'dragon_boss'
          ? best.y - 68
          : (best.type === 'boss' || best.type === 'slide_boss' || best.type === 'savannah_boss')
            ? best.y - 84
            : (best.type === 'spider' || best.type === 'bedbug')
              ? best.y - 16
              : (best.type === 'hyena' || best.type === 'scorpion')
                ? best.y - 34
                : best.y - 46;
        const sx = p.x + (tx >= p.x ? 22 : -22);
        const sy = p.y - 54;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.max(1, Math.hypot(dx, dy));
        p.facing = dx >= 0 ? 1 : -1;
        vx = (dx / d) * 470;
        vy = (dy / d) * 470;
      }

      s.playerDarts.push({
        x: p.x + p.facing * 24,
        y: p.y - 54,
        vx,
        vy,
        life: 2.2
      });
    }

    shootArrow() {
      const s = this.state;
      const p = s.player;
      if (!s.inventory.includes('bow') || p.arrowCooldown > 0 || s.mode !== 'play') return;

      p.arrowCooldown = 0.45;
      p.actionAnim = 0.7;
      BunnyAudio.play('arrow');

      // Aim smoothly toward nearest enemy in dungeon, otherwise fire straight ahead!
      let vx = p.facing * 430;
      let vy = 0;
      if (s.dungeonEnemies.length > 0) {
        const frozenDragons = s.dungeonEnemies.filter((en) => en.type === 'dragon_boss' && en.frozenTimer > 0);
        const pool = frozenDragons.length > 0 ? frozenDragons : s.dungeonEnemies;
        let best = pool[0];
        let bestD = Infinity;
        for (const e of pool) {
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        const tx = best.x;
        const ty = best.type === 'dragon_boss'
          ? best.y - 68
          : (best.type === 'boss' || best.type === 'slide_boss' || best.type === 'savannah_boss')
            ? best.y - 84
            : (best.type === 'spider' || best.type === 'bedbug')
              ? best.y - 16
              : (best.type === 'hyena' || best.type === 'scorpion')
                ? best.y - 34
                : best.y - 46;
        const sx = p.x + (tx >= p.x ? 22 : -22);
        const sy = p.y - 54;
        const dx = tx - sx;
        const dy = ty - sy;
        const d = Math.max(1, Math.hypot(dx, dy));
        p.facing = dx >= 0 ? 1 : -1;
        vx = (dx / d) * 440;
        vy = (dy / d) * 440;
      }

      s.playerArrows.push({
        x: p.x + p.facing * 24,
        y: p.y - 54,
        vx,
        vy,
        life: 2.2
      });
    }

    performSwordSlash() {
      const s = this.state;
      const p = s.player;
      if (!s.inventory.includes('sword') || p.slashCooldown > 0) return;

      p.slashAnim = 1.0;
      p.slashCooldown = 0.34;
      BunnyAudio.play('slash');
      this.spawnParticles(p.x + p.facing * 42, p.y - 52, 'spark', 6);

      let hitAny = false;
      for (let i = s.dungeonEnemies.length - 1; i >= 0; i--) {
        const e = s.dungeonEnemies[i];
        if (!e) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const inLairMiddle = e.type === 'evil_bunny_boss' && Math.hypot(p.x - 480, p.y - 206) <= 105;
        const reach = e.type === 'evil_bunny_boss'
          ? (inLairMiddle ? 215 : 148)
          : (e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'apple_tree' || e.type === 'forest_boss') ? 136 : 108;
        const inFront = e.type === 'evil_bunny_boss' ? (inLairMiddle || dx * p.facing > -40) : dx * p.facing > -35;
        if (Math.hypot(dx, dy) <= reach && inFront) {
          hitAny = true;

          // KILLER BUNNY BOSS RULE: Must be on the Big Platform / Middle! Slashing him makes him NOTICE you -> GET OUT OF THE WAY! Do 10 times!
          if (e.type === 'evil_bunny_boss') {
            if (p.y > 282) {
              BunnyAudio.play('block');
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Too far from the little pad! Wait until he runs to the OTHER SIDE, get into the MIDDLE of the big platform, and SLASH him!');
              }
              continue;
            }
            if (e.state === 'noticed_warn' || e.state === 'noticed_attack') {
              BunnyAudio.play('block');
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'He ALREADY noticed you — GET OUT OF THE WAY of his fire blast first!');
              }
              continue;
            }
            p.facing = e.x >= p.x ? 1 : -1;
            e.hp -= 1;
            e.hitFlash = 0.3;
            BunnyAudio.play('enemy_hit');
            BunnyAudio.play('evil');
            this.spawnParticles(e.x, e.y - 62, 'magic', 22);
            this.spawnParticles(e.x, e.y - 62, 'spark', 14);
            if (e.hp <= 0) {
              this.markNightCloneDefeated(e);
              s.dungeonEnemies.splice(i, 1);
              BunnyAudio.play('enemy_die');
              if (s.dungeonEnemies.length === 0) {
                this.completeDungeonRoom(e.x, e.y);
                return true;
              }
              this.queueSpeech('player', e.isNightClone ? 'BOOM!! Night Clone shattered! Now finish the REAL Killer Bunny!' : 'Got one — watch out for the Night Clone (or survive until Daytime)!');
              continue;
            }
            // HE NOTICES YOU!! Turns to lock onto you and blasts FIRE so you have to GET OUT OF THE WAY!
            e.state = 'noticed_warn';
            e.timer = 0.68;
            e.cornerSweep = false;
            e.onFarSide = false;
            e.fireActive = false;
            e.facing = p.x >= e.x ? 1 : -1;
            e.lockAngle = Math.atan2((p.y - 36) - (e.y - 46), p.x - e.x);
            this.queueSpeech('player', `SLASH ${10 - e.hp} / 10!! HE NOTICED YOU — GET OUT OF THE WAY!!`);
            continue;
          }

          // DRAGON BOSS RULE: Flies overhead — must be frozen by Water Gun (G) then hit ONCE with a Dart (R)!
          if (e.type === 'dragon_boss') {
            BunnyAudio.play('block');
            this.spawnParticles(e.x, e.y - 60, 'spark', 10);
            if (!s.activeSpeech) {
              this.queueSpeech('player', e.frozenTimer > 0
                ? 'He\'s FROZEN!! Hit him ONCE with a DART (press R or click 🎯 DART) before he defreezes!'
                : 'Too high & armored for my Sword! Squirt the Dragon with my WATER GUN (G) to FREEZE him, then hit him ONCE with a DART (R)!');
            }
            continue;
          }

          // FOREST BOSS RULE: Rolling shell deflects sword — use the Boomerang (T) to stop him!
          if (e.type === 'forest_boss') {
            BunnyAudio.play('block');
            this.spawnParticles(e.x, e.y - 48, 'spark', 10);
            if (!s.activeSpeech) {
              this.queueSpeech('player', e.state === 'rolling'
                ? 'CLANG! He\'s rolling too fast! Dodge into the corners and hit him with the BOOMERANG (T or 🪃 BOOMERANG)!'
                : 'He\'s up on the ceiling! Defeat the Mini Bosses he spat out!');
            }
            continue;
          }

          // SAVANNAH BOSS RULE: Reflect his Slimeballs with the Reflect Shield to FREEZE him, then strike him with your Sword (a bunch of cycles)!
          if (e.type === 'savannah_boss') {
            if (!(e.frozenTimer > 0)) {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 84, 'spark', 10);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'CLANG! Too tough! Hold your REFLECT SHIELD to bounce his SLIMEBALL back at him and FREEZE him first!');
              }
              continue;
            }
            e.hp -= 1;
            e.hitFlash = 0.22;
            e.frozenHitsLeft = Math.max(0, (e.frozenHitsLeft || 1) - 1);
            BunnyAudio.play('enemy_hit');
            this.spawnParticles(e.x, e.y - 84, 'magic', 16);

            if (e.hp <= 0) {
              this.markNightCloneDefeated(e);
              s.dungeonEnemies.splice(i, 1);
              BunnyAudio.play('enemy_die');
              if (s.dungeonEnemies.length === 0) {
                this.completeDungeonRoom(e.x, e.y);
                return true;
              }
              this.queueSpeech('player', e.isNightClone ? 'BOOM!! Savannah Lion Night Clone down! Now finish the real one!' : 'One Lion Boss down — finish the Night Clone or hold out until Daytime!');
              continue;
            }

            if (e.frozenHitsLeft <= 0) {
              e.frozenTimer = 0;
              e.state = 'chase';
              e.timer = 0.25;
              e.x = Math.max(130, Math.min(790, e.x + p.facing * 54));
              BunnyAudio.play('roar');
              this.spawnParticles(e.x, e.y - 80, 'dust', 12);
              this.queueSpeech('player', 'Nice strikes! He thawed out — get ready to REFLECT his next Slimeball to freeze him again!');
            }
            continue;
          }

          // SLIDE BOSS RULE: Must be hit with a DART first, then strike with Sword!
          if (e.type === 'slide_boss') {
            if (!(e.dartStunTimer > 0)) {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 78, 'spark', 10);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'SLIP! Too slippery! Throw a DART (R or 🎯 DART) at the Slide Boss first, then strike him with my Sword!');
              }
              continue;
            }
            e.hp -= 1;
            e.hitFlash = 0.22;
            e.dartHitsLeft = Math.max(0, (e.dartHitsLeft || 1) - 1);
            BunnyAudio.play('enemy_hit');
            this.spawnParticles(e.x, e.y - 78, 'magic', 16);

            if (e.hp <= 0) {
              this.markNightCloneDefeated(e);
              s.dungeonEnemies.splice(i, 1);
              BunnyAudio.play('enemy_die');
              if (s.dungeonEnemies.length === 0) {
                this.completeDungeonRoom(e.x, e.y);
                return true;
              }
              this.queueSpeech('player', e.isNightClone ? 'BOOM!! Slide Boss Night Clone down! Now finish the real one!' : 'One Slide Boss down — finish the Night Clone or hold out until Daytime!');
              continue;
            }

            if (e.dartHitsLeft <= 0) {
              e.dartStunTimer = 0;
              e.state = 'chase';
              e.timer = 1.5;
              e.x = Math.max(130, Math.min(790, e.x + p.facing * 52));
              BunnyAudio.play('roar');
              this.queueSpeech('player', 'Nice hits! He shook off the dart — HOLD SHIELD to block and throw another Dart!');
            }
            continue;
          }

          // CAVE BOSS RULE: Must be FROZEN IN FEAR by an Arrow to take Sword strikes (2 strikes then unfreezes)!
          if (e.type === 'boss') {
            if (!(e.frozenTimer > 0)) {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 72, 'spark', 10);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'CLANG! Too tough! Shoot him with an ARROW (E or 🏹 SHOOT) first so he gets Frozen in Fear!');
              }
              continue;
            }
            e.hp -= 1;
            e.hitFlash = 0.22;
            e.frozenHitsLeft = Math.max(0, (e.frozenHitsLeft || 1) - 1);
            BunnyAudio.play('enemy_hit');
            this.spawnParticles(e.x, e.y - 75, 'magic', 16);

            if (e.hp <= 0) {
              this.markNightCloneDefeated(e);
              s.dungeonEnemies.splice(i, 1);
              BunnyAudio.play('enemy_die');
              if (s.dungeonEnemies.length === 0) {
                this.completeDungeonRoom(e.x, e.y);
                return true;
              }
              this.queueSpeech('player', e.isNightClone ? 'BOOM!! Cave Monster Night Clone down! Now finish the real one!' : 'One Cave Monster down — finish the Night Clone or hold out until Daytime!');
              continue;
            }

            if (e.frozenHitsLeft <= 0) {
              // Unfreezes right after 2 sword strikes!
              e.frozenTimer = 0;
              e.state = 'chase';
              e.timer = 1.6;
              e.x = Math.max(130, Math.min(790, e.x + p.facing * 56));
              BunnyAudio.play('roar');
              this.spawnParticles(e.x, e.y - 80, 'dust', 12);
              this.queueSpeech('player', '2 strikes landed — he UNFROZE!! DODGE and shoot another Arrow!');
            }
            continue;
          }

          // Standard dungeon enemies (Plants, Werewolves, Mini Spiders)
          const dmg = e.stunTimer > 0 ? 2 : 1;
          e.hp -= dmg;
          e.hitFlash = 0.2;
          e.stunTimer = 0;
          if (e.type !== 'plant' && e.type !== 'apple_tree') {
            e.x = Math.max(110, Math.min(820, e.x + p.facing * 52));
          }
          BunnyAudio.play('enemy_hit');
          this.spawnParticles(e.x, e.y - 36, 'spark', 12);

          if (e.hp <= 0) {
            this.handleEnemyDefeated(i);
            if (s.mode !== 'play') return true;
          }
        }
      }

      // Sword can slice Plant Thorn Balls / Bones / Venom (NOT Boss boulders, Reflectable Slimeballs, or Apples!)
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const pr = s.projectiles[i];
        if (!pr.fromBoss && !pr.reflectable && !pr.pierceShield && Math.hypot(pr.x - (p.x + p.facing * 40), pr.y - (p.y - 45)) < 68) {
          BunnyAudio.play('block');
          this.spawnParticles(pr.x, pr.y, 'spark', 8);
          s.projectiles.splice(i, 1);
        }
      }
      return hitAny;
    }

    handleEnemyDefeated(index) {
      const s = this.state;
      const e = s.dungeonEnemies[index];
      if (!e) return;
      this.markNightCloneDefeated(e);
      if (e.type === 'evil_bunny_boss') {
        s.dungeonEnemies.splice(index, 1);
        BunnyAudio.play('enemy_die');
        if (s.dungeonEnemies.length === 0) {
          this.completeDungeonRoom(e.x, e.y);
        }
        return;
      }
      BunnyAudio.play('enemy_die');
      this.spawnParticles(e.x, e.y - 40, 'magic', 22);
      const dropX = Math.max(150, Math.min(780, e.x));
      const dropY = Math.max(310, Math.min(378, e.y - 10));
      s.dungeonEnemies.splice(index, 1);

      if (s.hearts < s.maxHearts || Math.random() < 0.5) {
        s.heartPickups.push({ x: dropX, y: dropY });
      }

      // FOREST BOSS CEILING MINI-BOSS WAVE CHECK!
      if (e.type === 'forest_mini' && s.room === 'forest_2') {
        const anyMinisLeft = s.dungeonEnemies.some((en) => en.type === 'forest_mini');
        if (!anyMinisLeft) {
          const ceilingBosses = s.dungeonEnemies.filter((en) => en.type === 'forest_boss' && (en.state === 'ceiling' || en.state === 'spitting'));
          const targets = ceilingBosses.length > 0 ? ceilingBosses : s.dungeonEnemies.filter((en) => en.type === 'forest_boss');
          let droppedAny = false;
          for (const fb of targets) {
            fb.hp = Math.max(0, fb.hp - 1);
            fb.hitFlash = 0.3;
            this.spawnParticles(fb.x, fb.y, 'magic', 24);
            if (fb.hp <= 0) {
              this.markNightCloneDefeated(fb);
              const fbIdx = s.dungeonEnemies.indexOf(fb);
              if (fbIdx >= 0) s.dungeonEnemies.splice(fbIdx, 1);
            } else {
              fb.state = 'dropping';
              fb.orbitSpeed = Math.min(3.3, (fb.orbitSpeed || 2.35) + 0.18);
              droppedAny = true;
            }
          }
          if (s.dungeonEnemies.length === 0) {
            this.completeDungeonRoom(dropX, dropY);
            return;
          }
          if (droppedAny) {
            const lead = targets.find((fb) => fb.hp > 0);
            BunnyAudio.play('roar');
            if (lead) {
              this.queueSpeech('player', `Wave ${5 - lead.hp} of 5 cleared!! Watch out — he\'s dropping back down to roll around the poison pool! Dodge into the corners and throw the Boomerang!`);
            }
          }
        }
        return;
      }

      if (s.dungeonEnemies.length === 0) {
        this.completeDungeonRoom(dropX, dropY);
      }
    }

    updateDungeonCombat(dt) {
      const s = this.state;
      const p = s.player;
      const inDungeon = BunnyWorldData.isDungeonRoom(s.room);

      if (p.slashAnim > 0) p.slashAnim = Math.max(0, p.slashAnim - dt * 4.2);
      if (p.slashCooldown > 0) p.slashCooldown = Math.max(0, p.slashCooldown - dt);
      if (p.arrowCooldown > 0) p.arrowCooldown = Math.max(0, p.arrowCooldown - dt);
      if (p.dartCooldown > 0) p.dartCooldown = Math.max(0, p.dartCooldown - dt);
      if (p.boomerangCooldown > 0) p.boomerangCooldown = Math.max(0, p.boomerangCooldown - dt);
      if (p.waterCooldown > 0) p.waterCooldown = Math.max(0, p.waterCooldown - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

      if (!inDungeon || s.mode !== 'play') {
        p.isBlocking = false;
        return;
      }

      // Keep Cloner 3000 Night Clones synced live as Night falls or Day returns!
      this.syncNightClones(false);

      // If player clicked an enemy, run into sword range and auto-slash!
      if (p.pendingEnemy) {
        const e = s.dungeonEnemies.find((en) => en.id === p.pendingEnemy);
        if (!e) {
          p.pendingEnemy = null;
        } else {
          const dist = Math.hypot(e.x - p.x, e.y - p.y);
          const slashRange = (e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss') ? 115 : 88;
          if (dist <= slashRange) {
            p.facing = e.x >= p.x ? 1 : -1;
            p.targetX = p.x;
            p.targetY = p.y;
            if (p.slashCooldown <= 0) {
              p.pendingEnemy = null;
              this.performSwordSlash();
            }
          } else {
            const room = BunnyWorldData.getRoomData(s.room, s);
            const wb = room.walkBounds;
            const side = p.x >= e.x ? 1 : -1;
            p.targetX = Math.max(wb.minX, Math.min(wb.maxX, e.x + side * (slashRange - 14)));
            p.targetY = Math.max(wb.minY, Math.min(wb.maxY, e.y));
          }
        }
      }

      // Pick up dropped healing Hearts!
      for (let i = s.heartPickups.length - 1; i >= 0; i--) {
        const hp = s.heartPickups[i];
        if (Math.hypot(p.x - hp.x, p.y - hp.y) < 42) {
          s.heartPickups.splice(i, 1);
          if (s.hearts < s.maxHearts) {
            s.hearts = Math.min(s.maxHearts, s.hearts + 1);
            BunnyAudio.play('heal');
            this.spawnParticles(p.x, p.y - 70, 'heart', 6);
          }
        }
      }

      // Auto-collect dropped Bow & Arrows, landed Reflect Shield, or Water Gun if player walks over it!
      if (s.bowPickup && Math.hypot(p.x - s.bowPickup.x, p.y - s.bowPickup.y) < 48) {
        this.collectBowPickup();
      }
      if (s.waterGunPickup && Math.hypot(p.x - s.waterGunPickup.x, p.y - s.waterGunPickup.y) < 50) {
        this.collectWaterGunPickup();
      }
      if (s.reflectShieldPickup) {
        const rp = s.reflectShieldPickup;
        if (rp.falling) {
          rp.y += (rp.vy || 430) * dt;
          if (rp.y >= rp.targetY) {
            rp.y = rp.targetY;
            rp.falling = false;
            s.screenShake = 0.45;
            BunnyAudio.play('reflect');
            this.spawnParticles(rp.x, rp.y, 'magic', 22);
            this.spawnParticles(rp.x, rp.y, 'spark', 14);
          }
        } else if (Math.hypot(p.x - rp.x, p.y - rp.y) < 52) {
          this.collectReflectShieldPickup();
        }
      }

      // Player Arrows update (Arrow freezes Big Cave Monster in fear!)
      for (let i = s.playerArrows.length - 1; i >= 0; i--) {
        const ar = s.playerArrows[i];
        ar.x += ar.vx * dt;
        ar.y += ar.vy * dt;
        ar.life -= dt;

        if (ar.life <= 0 || ar.x < 0 || ar.x > CANVAS_W || ar.y < 0 || ar.y > SCENE_H) {
          s.playerArrows.splice(i, 1);
          continue;
        }

        let hitEnemy = false;
        for (let j = s.dungeonEnemies.length - 1; j >= 0; j--) {
          const e = s.dungeonEnemies[j];
          const isBig = e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss';
          const ey = isBig ? e.y - 84 : e.type === 'spider' ? e.y - 16 : (e.type === 'hyena' || e.type === 'scorpion') ? e.y - 34 : e.y - 46;
          const hitRad = isBig ? 64 : 36;
          if (Math.hypot(ar.x - e.x, ar.y - ey) < hitRad) {
            hitEnemy = true;
            if (e.type === 'boss') {
              // FREEZE THE BIG CAVE MONSTER IN FEAR FOR 2 SWORD STRIKES!
              const alreadyFrozen = e.frozenTimer > 0;
              e.frozenTimer = 4.8;
              e.frozenHitsLeft = 2;
              e.state = 'chase';
              e.rangedRock = false;
              e.hitFlash = 0.2;
              BunnyAudio.play('freeze');
              this.spawnParticles(e.x, e.y - 85, 'spark', 20);
              if (!alreadyFrozen) {
                this.queueSpeech('player', 'BULLSEYE!! He\'s FROZEN IN FEAR! Quick — strike him 2 TIMES with my Sword before he unfreezes!');
              }
            } else if (e.type === 'savannah_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 86, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Arrows bounce right off! Hold your REFLECT SHIELD to bounce his SLIMEBALL back at him and FREEZE him!');
              }
            } else if (e.type === 'evil_bunny_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 60, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'His fire burned that right up! Wait until he runs to the OTHER SIDE, get in the MIDDLE, and SLASH him with your Sword!');
              }
            } else if (e.type === 'dragon_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 68, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Arrows bounce off the Dragon! Squirt him with the WATER GUN (G) to FREEZE him, then hit him ONCE with a DART (R)!');
              }
            } else if (e.type === 'evil_bunny_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 60, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'His fire burned that Dart up! Wait until he runs to the OTHER SIDE, get in the MIDDLE of the big platform, and SLASH him with your Sword!');
              }
            } else if (e.type === 'slide_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 80, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Arrows bounce right off the Slide Boss! I need to throw a DART (R or 🎯 DART) at him!');
              }
            } else {
              e.hp -= 1;
              e.hitFlash = 0.2;
              BunnyAudio.play('enemy_hit');
              this.spawnParticles(e.x, ey, 'spark', 10);
              if (e.hp <= 0) {
                this.handleEnemyDefeated(j);
              }
            }
            break;
          }
        }
        if (hitEnemy) {
          s.playerArrows.splice(i, 1);
        }
      }

      // Player Darts update (Dart stuns Slide Boss so you can strike him with your Sword!)
      for (let i = s.playerDarts.length - 1; i >= 0; i--) {
        const dr = s.playerDarts[i];
        dr.x += dr.vx * dt;
        dr.y += dr.vy * dt;
        dr.life -= dt;

        if (dr.life <= 0 || dr.x < 0 || dr.x > CANVAS_W || dr.y < 0 || dr.y > SCENE_H) {
          s.playerDarts.splice(i, 1);
          continue;
        }

        let hitEnemy = false;
        for (let j = s.dungeonEnemies.length - 1; j >= 0; j--) {
          const e = s.dungeonEnemies[j];
          const isBig = e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'dragon_boss';
          const ey = e.type === 'dragon_boss' ? e.y - 68 : isBig ? e.y - 84 : (e.type === 'spider' || e.type === 'bedbug') ? e.y - 16 : (e.type === 'hyena' || e.type === 'scorpion') ? e.y - 34 : e.y - 44;
          const hitRad = e.type === 'dragon_boss' ? 82 : isBig ? 64 : 36;
          if (Math.hypot(dr.x - e.x, dr.y - ey) < hitRad) {
            hitEnemy = true;
            if (e.type === 'dragon_boss') {
              if (e.frozenTimer > 0) {
                // 1-HIT-ONLY RULE: Hitting frozen Dragon with a Dart deals 1 damage and IMMEDIATELY DEFREEZES him!
                e.hp -= 1;
                e.hitFlash = 0.28;
                e.frozenTimer = 0;
                e.frozenHitsLeft = 0;
                e.state = 'circle';
                e.swoopTimer = 3.8;
                e.fireTimer = 1.65;
                BunnyAudio.play('enemy_hit');
                this.spawnParticles(e.x, e.y - 68, 'magic', 24);
                this.spawnParticles(e.x, e.y - 68, 'spark', 14);
                if (e.hp <= 0) {
                  this.markNightCloneDefeated(e);
                  s.dungeonEnemies.splice(j, 1);
                  s.playerDarts.splice(i, 1);
                  BunnyAudio.play('enemy_die');
                  if (s.dungeonEnemies.length === 0) {
                    this.completeDungeonRoom(e.x, e.y);
                    return;
                  }
                  this.queueSpeech('player', e.isNightClone ? 'BOOM!! Dragon Night Clone shattered! Now finish the REAL Flying Dragon!' : 'One Dragon down — finish the Night Clone or hold out until Daytime!');
                  break;
                }
                BunnyAudio.play('dragon');
                this.queueSpeech('player', `DIRECT DART HIT (${e.hp} HP left)!! He DEFROZED right after 1 hit — squirt him with the WATER GUN (G) again!`);
              } else {
                BunnyAudio.play('block');
                this.spawnParticles(e.x, e.y - 68, 'spark', 10);
                if (!s.activeSpeech) {
                  this.queueSpeech('player', 'CLANG! Too fast & scaly! Squirt the Dragon with the WATER GUN (G) to FREEZE him first, then hit him ONCE with a DART (R)!');
                }
              }
            } else if (e.type === 'evil_bunny_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 60, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'His fire burned that Dart up! Wait until he runs to the OTHER SIDE, get in the MIDDLE of the big platform, and SLASH him with your Sword!');
              }
            } else if (e.type === 'slide_boss') {
              const alreadyStunned = e.dartStunTimer > 0;
              e.dartStunTimer = 4.6;
              e.dartHitsLeft = 2;
              e.state = 'chase';
              e.rangedBall = false;
              e.hitFlash = 0.22;
              BunnyAudio.play('freeze');
              this.spawnParticles(e.x, e.y - 85, 'magic', 20);
              if (!alreadyStunned) {
                this.queueSpeech('player', 'DIRECT DART HIT!! Now rush in and STRIKE him with my Iron Sword!');
              }
            } else if (e.type === 'savannah_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 86, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Darts bounce right off! Use your REFLECT SHIELD to bounce his SLIMEBALL back at him and FREEZE him!');
              }
            } else if (e.type === 'boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 80, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'Darts bounce right off the Big Cave Monster! Shoot him with an ARROW (E or 🏹 SHOOT) to freeze him!');
              }
            } else {
              e.hp -= 1;
              e.hitFlash = 0.2;
              BunnyAudio.play('enemy_hit');
              this.spawnParticles(e.x, ey, 'spark', 10);
              if (e.hp <= 0) {
                this.handleEnemyDefeated(j);
              }
            }
            break;
          }
        }
        if (hitEnemy) {
          s.playerDarts.splice(i, 1);
        }
      }

      // Central Poison Pool Hazard in forest_2 (dodge into the corners to stay safe!)
      if (s.room === 'forest_2' && !s.flags.forestBossDefeated) {
        const nx = (p.x - 480) / 136;
        const ny = (p.y - 348) / 31;
        if (nx * nx + ny * ny < 1 && p.invulnTimer <= 0) {
          p.invulnTimer = 1.15;
          BunnyAudio.play('bonk');
          this.spawnParticles(p.x, p.y - 20, 'evil', 10);
          this.damagePlayer(1, s.activeSpeech ? null : 'OUCH!! Toxic Poison Area in the middle — stay out in the corners!');
        }
      }

      // Player Boomerangs update (Stops Rolling Forest Boss -> he climbs to ceiling & spits Mini Bosses!)
      for (let i = s.playerBoomerangs.length - 1; i >= 0; i--) {
        const bm = s.playerBoomerangs[i];
        bm.elapsed += dt;
        bm.life -= dt;
        if (bm.elapsed > 0.58) {
          bm.returning = true;
        }
        if (bm.returning) {
          const dx = p.x - bm.x;
          const dy = (p.y - 52) - bm.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          bm.vx = (dx / d) * 480;
          bm.vy = (dy / d) * 480;
          if (d < 30) {
            s.playerBoomerangs.splice(i, 1);
            continue;
          }
        }
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;

        if (bm.life <= 0 || bm.x < -30 || bm.x > CANVAS_W + 30 || bm.y < -30 || bm.y > SCENE_H + 30) {
          s.playerBoomerangs.splice(i, 1);
          continue;
        }

        let hitTarget = false;
        for (let j = s.dungeonEnemies.length - 1; j >= 0; j--) {
          const e = s.dungeonEnemies[j];
          const ey = e.type === 'forest_boss' ? e.y - 48 : e.type === 'apple_tree' ? e.y - 80 : e.y - 36;
          const rad = (e.type === 'forest_boss' || e.type === 'apple_tree') ? 66 : 38;
          if (Math.hypot(bm.x - e.x, bm.y - ey) < rad) {
            hitTarget = true;
            if (e.type === 'forest_boss') {
              if (e.state === 'rolling') {
                e.state = 'climbing';
                e.hitFlash = 0.28;
                BunnyAudio.play('enemy_hit');
                BunnyAudio.play('climb');
                this.spawnParticles(e.x, e.y - 48, 'magic', 24);
                this.queueSpeech('player', 'DIRECT BOOMERANG HIT!! He stopped rolling — now he\'s climbing up to the ceiling to spit out Mini Bosses!');
              } else {
                BunnyAudio.play('block');
              }
            } else if (e.type !== 'boss' && e.type !== 'slide_boss' && e.type !== 'savannah_boss' && e.type !== 'evil_bunny_boss') {
              e.hp -= 1;
              e.hitFlash = 0.2;
              BunnyAudio.play('enemy_hit');
              this.spawnParticles(e.x, ey, 'spark', 10);
              if (e.hp <= 0) this.handleEnemyDefeated(j);
            }
            break;
          }
        }
        if (hitTarget) {
          s.playerBoomerangs.splice(i, 1);
        }
      }

      // Player Water Gun stream update (FREEZES the Flying Dragon Boss so you can hit him ONCE with a Dart!)
      for (let i = s.playerWater.length - 1; i >= 0; i--) {
        const wj = s.playerWater[i];
        const liveDragon = s.dungeonEnemies.find((en) => en.type === 'dragon_boss');
        if (liveDragon) {
          const tdx = liveDragon.x - wj.x;
          const tdy = (liveDragon.y - 68) - wj.y;
          const td = Math.max(1, Math.hypot(tdx, tdy));
          wj.vx = (tdx / td) * 680;
          wj.vy = (tdy / td) * 680;
        }
        wj.x += wj.vx * dt;
        wj.y += wj.vy * dt;
        wj.life -= dt;
        if (wj.life <= 0 || wj.x < -20 || wj.x > CANVAS_W + 20 || wj.y < -20 || wj.y > SCENE_H + 20) {
          s.playerWater.splice(i, 1);
          continue;
        }
        let hitEnemy = false;
        for (let j = s.dungeonEnemies.length - 1; j >= 0; j--) {
          const e = s.dungeonEnemies[j];
          const ey = e.type === 'dragon_boss' ? e.y - 68 : e.type === 'bedbug' ? e.y - 16 : e.y - 54;
          const rad = e.type === 'dragon_boss' ? 96 : 42;
          if (Math.hypot(wj.x - e.x, wj.y - ey) < rad) {
            hitEnemy = true;
            if (e.type === 'dragon_boss') {
              const wasFrozen = e.frozenTimer > 0;
              e.frozenTimer = 5.0;
              e.frozenHitsLeft = 1;
              e.state = 'frozen';
              e.hitFlash = 0.22;
              BunnyAudio.play('freeze');
              this.spawnParticles(e.x, e.y - 68, 'magic', 24);
              if (!wasFrozen) {
                this.queueSpeech('player', 'SPLASH!! The Water Gun FROZE the Dragon solid!! Quick — hit him ONCE with a DART (press R or click 🎯 DART) before he defreezes!');
              }
            } else if (e.type === 'evil_bunny_boss') {
              BunnyAudio.play('block');
              this.spawnParticles(e.x, e.y - 60, 'spark', 8);
              if (!s.activeSpeech) {
                this.queueSpeech('player', 'His fire steamed that water right away! Wait until he\'s on the OTHER SIDE, get in the MIDDLE, and SLASH him with your Sword!');
              }
            } else {
              e.stunTimer = Math.max(e.stunTimer || 0, 0.7);
              e.hitFlash = 0.16;
              BunnyAudio.play('water');
              this.spawnParticles(e.x, ey, 'magic', 10);
            }
            break;
          }
        }
        if (hitEnemy) {
          s.playerWater.splice(i, 1);
        }
      }

      // Enemy AI loop!
      for (const e of s.dungeonEnemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.frozenTimer > 0) {
          e.frozenTimer = Math.max(0, e.frozenTimer - dt);
          if (e.frozenTimer <= 0) {
            e.frozenHitsLeft = 0;
            e.state = e.type === 'dragon_boss' ? 'circle' : 'chase';
            e.timer = 1.4;
            if (e.type === 'dragon_boss') {
              e.swoopTimer = 3.8;
              BunnyAudio.play('dragon');
            } else {
              BunnyAudio.play('roar');
            }
          }
          continue;
        }
        if (e.dartStunTimer > 0) {
          e.dartStunTimer = Math.max(0, e.dartStunTimer - dt);
          if (e.dartStunTimer <= 0) {
            e.dartHitsLeft = 0;
            e.state = 'chase';
            e.timer = 1.4;
            BunnyAudio.play('roar');
          }
          continue;
        }
        if (e.stunnedArmorTimer > 0) {
          e.stunnedArmorTimer = Math.max(0, e.stunnedArmorTimer - dt);
          if (e.stunnedArmorTimer <= 0) {
            e.stunHitsLeft = 0;
            e.state = 'chase';
            e.timer = 1.3;
            BunnyAudio.play('roar');
          }
          continue;
        }
        if (e.stunTimer > 0) {
          e.stunTimer = Math.max(0, e.stunTimer - dt);
          continue;
        }

        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const dist = Math.hypot(dx, dy);
        e.facing = dx >= 0 ? 1 : -1;
        e.timer -= dt;

        if (e.type === 'plant') {
          if (e.state === 'idle') {
            if (e.timer <= 0) {
              e.state = 'windup';
              e.timer = 0.65;
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.35;
              if (dist < 92) {
                this.resolveEnemyHitOnPlayer(e, 1);
              } else {
                const spd = 210;
                const d = Math.max(1, dist);
                s.projectiles.push({
                  x: e.x + e.facing * 24,
                  y: e.y - 54,
                  vx: (dx / d) * spd,
                  vy: ((p.y - 45) - (e.y - 54)) / d * spd,
                  r: 10,
                  kind: 'thorn',
                  fromBoss: false,
                  life: 3.0
                });
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'idle';
              e.timer = 1.65;
            }
          }
        } else if (e.type === 'spider' || e.type === 'bedbug') {
          // Quick darting Mini Spider or Ultra-Short Shield-Piercing Bed Bug!
          const meleeRange = e.type === 'bedbug' ? 58 : 54;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 120;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.78 * dt;
              e.y = Math.max(296, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = e.type === 'bedbug' ? 0.48 : 0.45;
              BunnyAudio.play(e.type === 'bedbug' ? 'bedbug' : 'spider');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.25;
              e.x = Math.max(95, Math.min(845, e.x + e.facing * 26));
              if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 20) {
                this.resolveEnemyHitOnPlayer(e, 1);
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 0.85;
            }
          }
        } else if (e.type === 'dragon_boss') {
          // FLYING WORKBENCH DRAGON: Flies in a circle around the arena AND periodically swoops into the middle!
          e.fireTimer = (e.fireTimer || 1.6) - dt;
          e.swoopTimer = (e.swoopTimer || 4.0) - dt;

          if (e.state === 'circle') {
            e.circleAngle = (e.circleAngle || 0) + 1.55 * dt;
            const targetX = 480 + Math.cos(e.circleAngle) * 265;
            const targetY = 198 + Math.sin(e.circleAngle) * 58;
            e.x += (targetX - e.x) * Math.min(1, dt * 6);
            e.y += (targetY - e.y) * Math.min(1, dt * 6);
            e.facing = Math.sin(e.circleAngle) < 0 ? 1 : -1;

            if (e.fireTimer <= 0) {
              e.fireTimer = 1.85;
              const spd = 235;
              const fdx = p.x - e.x;
              const fdy = (p.y - 48) - (e.y - 54);
              const fd = Math.max(1, Math.hypot(fdx, fdy));
              BunnyAudio.play('dragon');
              s.projectiles.push({
                x: e.x + e.facing * 36,
                y: e.y - 54,
                vx: (fdx / fd) * spd,
                vy: (fdy / fd) * spd,
                r: 13,
                kind: 'fireball',
                fromBoss: false,
                life: 3.0
              });
            }

            if (e.swoopTimer <= 0) {
              e.state = 'swoop_middle';
              e.timer = 1.65;
              e.swoopFired = false;
              BunnyAudio.play('dragon');
            }
          } else if (e.state === 'swoop_middle') {
            // Swoop straight into the MIDDLE of the arena!
            const midX = 480;
            const midY = 302;
            const mdx = midX - e.x;
            const mdy = midY - e.y;
            const md = Math.hypot(mdx, mdy);
            if (md > 12) {
              e.x += (mdx / md) * 320 * dt;
              e.y += (mdy / md) * 320 * dt;
            } else if (!e.swoopFired) {
              e.swoopFired = true;
              BunnyAudio.play('dragon');
              // Breathe 3 blockable fireballs outward from the middle!
              for (const ang of [-0.45, 0, 0.45]) {
                const base = Math.atan2((p.y - 48) - (e.y - 52), p.x - e.x) + ang;
                s.projectiles.push({
                  x: e.x,
                  y: e.y - 52,
                  vx: Math.cos(base) * 230,
                  vy: Math.sin(base) * 230,
                  r: 13,
                  kind: 'fireball',
                  fromBoss: false,
                  life: 2.8
                });
              }
            }
            // Contact damage if player stands right in the middle during swoop!
            if (Math.hypot(p.x - e.x, p.y - (e.y + 32)) < 58 && p.invulnTimer <= 0) {
              this.resolveEnemyHitOnPlayer(e, 1);
            }
            if (e.timer <= 0) {
              e.state = 'circle';
              e.swoopTimer = 4.2;
              e.fireTimer = 1.4;
            }
          }
        } else if (e.type === 'zombie' || e.type === 'slime' || e.type === 'hyena' || e.type === 'arctic_fox' || e.type === 'forest_mini') {
          const meleeRange = e.type === 'arctic_fox' || e.type === 'forest_mini' ? 66 : e.type === 'hyena' ? 72 : e.type === 'slime' ? 68 : 66;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 70;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.74 * dt;
              e.y = Math.max(298, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = e.type === 'arctic_fox' ? 0.46 : e.type === 'hyena' ? 0.5 : 0.54;
              BunnyAudio.play(e.type === 'arctic_fox' ? 'fox' : e.type === 'hyena' ? 'hyena' : e.type === 'slime' || e.type === 'forest_mini' ? 'slime' : 'zombie');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.28;
              e.x = Math.max(95, Math.min(845, e.x + e.facing * (e.type === 'arctic_fox' || e.type === 'hyena' ? 32 : 26)));
              if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 22) {
                this.resolveEnemyHitOnPlayer(e, 1);
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = e.type === 'arctic_fox' ? 0.85 : 1.0;
            }
          }
        } else if (e.type === 'apple_tree') {
          if (e.state === 'idle') {
            if (e.timer <= 0) {
              e.state = 'windup';
              e.timer = 0.65;
              BunnyAudio.play('thump');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.32;
              const spd = 235;
              const d = Math.max(1, dist);
              const baseVx = (dx / d) * spd;
              const baseVy = ((p.y - 46) - (e.y - 120)) / d * spd;
              for (const spread of [-0.14, 0.14]) {
                const cos = Math.cos(spread);
                const sin = Math.sin(spread);
                s.projectiles.push({
                  x: e.x + 18,
                  y: e.y - 120,
                  vx: baseVx * cos - baseVy * sin,
                  vy: baseVx * sin + baseVy * cos,
                  r: 12,
                  kind: 'apple',
                  fromBoss: false,
                  pierceShield: true,
                  life: 3.2
                });
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'idle';
              e.timer = 1.45;
            }
          }
        } else if (e.type === 'forest_boss') {
          if (e.state === 'rolling') {
            e.orbitAngle = (e.orbitAngle || 0) + (e.orbitSpeed || 2.35) * dt;
            e.x = 480 + Math.cos(e.orbitAngle) * 235;
            e.y = 348 + Math.sin(e.orbitAngle) * 44;
            if (Math.hypot(p.x - e.x, p.y - e.y) < 58 && p.invulnTimer <= 0) {
              p.invulnTimer = 1.05;
              BunnyAudio.play('bonk');
              this.damagePlayer(1, s.activeSpeech ? null : 'WHOA! Dodge into the CORNERS to avoid his roll around the poison pool!');
            }
          } else if (e.state === 'climbing') {
            const tx = 480;
            const ty = 112;
            const cdx = tx - e.x;
            const cdy = ty - e.y;
            const cd = Math.hypot(cdx, cdy);
            if (cd > 8) {
              e.x += (cdx / cd) * 290 * dt;
              e.y += (cdy / cd) * 290 * dt;
            } else {
              e.x = tx;
              e.y = ty;
              e.state = 'spitting';
              e.timer = 0.65;
              BunnyAudio.play('roar');
            }
          } else if (e.state === 'spitting') {
            if (e.timer <= 0) {
              e.state = 'ceiling';
              BunnyAudio.play('slime');
              this.spawnParticles(480, 128, 'magic', 24);
              const spots = [
                { x: 180, y: 344 },
                { x: 780, y: 344 },
                { x: 480, y: 396 }
              ];
              spots.forEach((sp, idx) => {
                s.dungeonEnemies.push({
                  id: `fmini_${Date.now()}_${idx}`,
                  type: 'forest_mini',
                  name: 'Forest Mini Boss',
                  x: sp.x,
                  y: sp.y,
                  hp: 2,
                  maxHp: 2,
                  facing: sp.x > p.x ? -1 : 1,
                  state: 'chase',
                  timer: 0.9 + idx * 0.25,
                  hitFlash: 0,
                  stunTimer: 0,
                  speed: 96 + idx * 6
                });
              });
            }
          } else if (e.state === 'ceiling') {
            e.x = 480 + Math.sin(this.time * 2.5) * 44;
            e.y = 112;
          } else if (e.state === 'dropping') {
            const tx = 480 + Math.cos(e.orbitAngle) * 235;
            const ty = 348 + Math.sin(e.orbitAngle) * 44;
            const ddx = tx - e.x;
            const ddy = ty - e.y;
            const dd = Math.hypot(ddx, ddy);
            if (dd > 10) {
              e.x += (ddx / dd) * 320 * dt;
              e.y += (ddy / dd) * 320 * dt;
            } else {
              e.x = tx;
              e.y = ty;
              e.state = 'rolling';
              s.screenShake = 0.45;
              BunnyAudio.play('stomp');
            }
          }
        } else if (e.type === 'scorpion') {
          const meleeRange = 68;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 82;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.65 * dt;
              e.y = Math.max(298, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = 0.52;
              BunnyAudio.play('scorpion');
            }
            if (e.timer <= 0 && dist > 135) {
              e.state = 'windup';
              e.timer = 0.54;
              e.shootVenom = true;
              BunnyAudio.play('scorpion');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.3;
              if (e.shootVenom) {
                e.shootVenom = false;
                const spd = 235;
                const d = Math.max(1, dist);
                s.projectiles.push({
                  x: e.x + e.facing * 18,
                  y: e.y - 52,
                  vx: (dx / d) * spd,
                  vy: ((p.y - 45) - (e.y - 52)) / d * spd,
                  r: 11,
                  kind: 'venom',
                  fromBoss: false,
                  life: 3.0
                });
              } else {
                e.x = Math.max(95, Math.min(845, e.x + e.facing * 26));
                if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 20) {
                  this.resolveEnemyHitOnPlayer(e, 1);
                }
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 1.75;
            }
          }
        } else if (e.type === 'savannah_boss') {
          // Continuously paces and shoots Reflectable Slimeballs nonstop without pausing!
          if (dist > 95) {
            const spd = e.speed || 78;
            e.x += (dx / dist) * spd * dt;
            e.y += (dy / dist) * spd * 0.65 * dt;
            e.y = Math.max(300, Math.min(396, e.y));
          }
          e.state = 'windup';
          e.rangedSlime = true;
          if (e.timer <= 0) {
            e.timer = 0.78;
            BunnyAudio.play('slime');
            const spd = 265;
            const sx = e.x + (dist > 12 ? (dx / dist) * Math.min(34, dist * 0.35) : e.facing * 6);
            const sy = e.y - 62;
            const aimDx = p.x - sx;
            const aimDy = (p.y - 48) - sy;
            const aimD = Math.hypot(aimDx, aimDy);
            const vx = aimD > 4 ? (aimDx / aimD) * spd : e.facing * spd;
            const vy = aimD > 4 ? (aimDy / aimD) * spd : 0;
            s.projectiles.push({
              x: sx,
              y: sy,
              vx,
              vy,
              r: 16,
              kind: 'boss_slimeball',
              fromBoss: false,
              reflectable: true,
              reflected: false,
              life: 3.4
            });
          }
        } else if (e.type === 'skeleton') {
          const meleeRange = 68;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 76;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.65 * dt;
              e.y = Math.max(298, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = 0.54;
              BunnyAudio.play('skeleton');
            }
            if (e.timer <= 0 && dist > 130) {
              e.state = 'windup';
              e.timer = 0.55;
              e.throwBone = true;
              BunnyAudio.play('skeleton');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.3;
              if (e.throwBone) {
                e.throwBone = false;
                const spd = 220;
                const d = Math.max(1, dist);
                s.projectiles.push({
                  x: e.x + e.facing * 22,
                  y: e.y - 56,
                  vx: (dx / d) * spd,
                  vy: ((p.y - 45) - (e.y - 56)) / d * spd,
                  r: 11,
                  kind: 'bone',
                  fromBoss: false,
                  life: 3.0
                });
              } else {
                e.x = Math.max(95, Math.min(845, e.x + e.facing * 26));
                if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 20) {
                  this.resolveEnemyHitOnPlayer(e, 1);
                }
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 1.8;
            }
          }
        } else if (e.type === 'slide_boss') {
          const meleeRange = 104;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 82;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.65 * dt;
              e.y = Math.max(300, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = 0.72;
              BunnyAudio.play('roar');
            }
            if (e.timer <= 0 && dist > 160) {
              e.state = 'windup';
              e.timer = 0.68;
              e.rangedBall = true;
              BunnyAudio.play('roar');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.34;
              if (e.rangedBall) {
                e.rangedBall = false;
                const spd = 235;
                const d = Math.max(1, dist);
                s.projectiles.push({
                  x: e.x + e.facing * 38,
                  y: e.y - 78,
                  vx: (dx / d) * spd,
                  vy: ((p.y - 45) - (e.y - 78)) / d * spd,
                  r: 13,
                  kind: 'slide_ball',
                  fromBoss: false, // Shield STILL blocks Slide Boss attacks if you HOLD Shield!
                  life: 3.0
                });
              } else {
                e.x = Math.max(100, Math.min(840, e.x + e.facing * 32));
                if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 24) {
                  this.resolveEnemyHitOnPlayer(e, 1);
                }
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 2.0;
            }
          }
        } else if (e.type === 'werewolf' || e.type === 'boss') {
          const meleeRange = e.type === 'boss' ? 105 : 74;
          if (e.state === 'chase') {
            if (dist > meleeRange) {
              const spd = e.speed || 85;
              e.x += (dx / dist) * spd * dt;
              e.y += (dy / dist) * spd * 0.65 * dt;
              e.y = Math.max(300, Math.min(396, e.y));
            } else {
              e.state = 'windup';
              e.timer = e.type === 'boss' ? 0.8 : 0.58;
              if (e.type === 'boss') BunnyAudio.play('roar');
            }
            if (e.type === 'boss' && e.timer <= 0 && dist > 165) {
              e.state = 'windup';
              e.timer = 0.75;
              e.rangedRock = true;
              BunnyAudio.play('roar');
            }
          } else if (e.state === 'windup') {
            if (e.timer <= 0) {
              e.state = 'attack';
              e.timer = 0.35;
              if (e.rangedRock) {
                e.rangedRock = false;
                const spd = 225;
                const d = Math.max(1, dist);
                s.projectiles.push({
                  x: e.x + e.facing * 38,
                  y: e.y - 78,
                  vx: (dx / d) * spd,
                  vy: ((p.y - 45) - (e.y - 78)) / d * spd,
                  r: 14,
                  kind: 'rock',
                  fromBoss: true,
                  life: 3.0
                });
              } else {
                e.x = Math.max(100, Math.min(840, e.x + e.facing * 32));
                if (Math.hypot(p.x - e.x, p.y - e.y) < meleeRange + 24) {
                  this.resolveEnemyHitOnPlayer(e, 1);
                }
              }
            }
          } else if (e.state === 'attack') {
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = e.type === 'boss' ? 2.2 : 1.1;
            }
          }
        } else if (e.type === 'evil_bunny_boss') {
          // KILLER BUNNY BOSS: Starts right in front of Second Pad, runs around the 4 corners breathing FIRE!
          // Rounds the RIGHT corner -> turns right in front of you and fire hits the Second Pad!
          // When you sneak into the MIDDLE while he's on the other side and SLASH him -> HE NOTICES YOU & blasts fire!
          const corners = [
            { x: 245, y: 256 }, // 0: Bottom-Left corner
            { x: 245, y: 164 }, // 1: Top-Left corner (other side)
            { x: 715, y: 164 }, // 2: Top-Right corner (other side)
            { x: 715, y: 256 }, // 3: Bottom-Right corner (right in front right!)
            { x: 480, y: 256 }  // 4: Right in front of Second Pad!
          ];

          if (e.state === 'noticed_warn') {
            e.hopY = Math.abs(Math.sin(this.time * 22)) * 8;
            e.fireActive = false;
            e.facing = p.x >= e.x ? 1 : -1;
            e.lockAngle = Math.atan2((p.y - 36) - (e.y - 46), p.x - e.x);
            if (e.timer <= 0) {
              e.state = 'noticed_attack';
              e.timer = 0.9;
              e.fireActive = true;
              e.fireAngle = e.lockAngle;
              const sinA = Math.sin(e.fireAngle);
              e.fireRange = sinA > 0.1
                ? Math.min(210, Math.max(95, (312 - (e.y - 46)) / sinA))
                : 210;
              e.fireSpread = 44;
              s.screenShake = 0.35;
              BunnyAudio.play('dragon');
            }
          } else if (e.state === 'noticed_attack') {
            e.hopY = 0;
            e.fireActive = true;
            e.fireAngle = e.lockAngle;
            const sinA = Math.sin(e.fireAngle);
            e.fireRange = sinA > 0.1
              ? Math.min(210, Math.max(95, (312 - (e.y - 46)) / sinA))
              : 210;
            e.fireSpread = 44;
            if (e.timer <= 0) {
              e.state = 'patrol';
              e.fireRange = 96;
              e.fireSpread = 24;
            }
          } else {
            // PATROL: Run around the 4 corners breathing fire!
            const idx = e.cornerIdx || 0;
            const tgt = corners[idx];
            const tdx = tgt.x - e.x;
            const tdy = tgt.y - e.y;
            const td = Math.hypot(tdx, tdy);
            const runSpeed = (e.speed || 195) + (e.maxHp - e.hp) * 6;
            if (td > 8) {
              e.x += (tdx / td) * runSpeed * dt;
              e.y += (tdy / td) * runSpeed * dt;
            } else {
              e.cornerIdx = (idx + 1) % corners.length;
            }
            e.hopY = Math.abs(Math.sin(this.time * 16)) * 10;
            e.fireActive = true;
            e.onFarSide = e.y < 194;

            // Right-corner turn sweep: when turning at the bottom-right corner to face right in front of you!
            const turningRightFront = (idx === 3 && e.y > 214) || (idx === 4 && e.x > 460);
            e.cornerSweep = turningRightFront;
            if (turningRightFront) {
              // Turns toward the front / Second Pad so fire sweeps right across the Second Pad (while Start Pad & Middle stay safe!)
              e.fireAngle = Math.atan2(294 - (e.y - 46), 480 - e.x);
              e.fireRange = 112;
              e.fireSpread = 32;
              e.facing = -1;
            } else {
              e.fireAngle = Math.atan2(tdy, tdx);
              e.fireRange = 96;
              e.fireSpread = 24;
              if (Math.abs(tdx) > 4) e.facing = tdx >= 0 ? 1 : -1;
            }
          }

          // Live FIRE BREATH collision check against Player!
          // START PAD (y >= 318) is ALWAYS 100% SAFE (both during patrol AND when he notices you and breathes fire!).
          // During patrol, the glowing Middle "SLASH HERE!" zone is also safe from circling fire;
          // once you slash him and he NOTICES you (noticed_attack), his aimed fire blast hits the Middle so you must dodge (e.g. to the Start Pad!).
          const onStartSafePad = p.y >= 318;
          const inMiddleSafeZone =
            ((p.x - 480) * (p.x - 480)) / (90 * 90) +
            ((p.y - 206) * (p.y - 206)) / (36 * 36) <= 1;
          if (e.fireActive && p.invulnTimer <= 0 && !onStartSafePad && (e.state === 'noticed_attack' || !inMiddleSafeZone)) {
            const mouthX = e.x;
            const mouthY = e.y - 46;
            const pdx = p.x - mouthX;
            const pdy = (p.y - 36) - mouthY;
            const pDist = Math.hypot(pdx, pdy);
            let hitByFire = false;
            if (pDist < (e.fireRange || 115)) {
              const ang = Math.atan2(pdy, pdx);
              let diff = ang - (e.fireAngle || 0);
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) < 0.42 || pDist < 34) {
                hitByFire = true;
              }
            }
            // Extra guarantee: standing on the Second Pad when he turns the right corner in front of you gets hit by the fire!
            if (e.cornerSweep && p.y >= 270 && p.y <= 318 && Math.abs(p.x - 480) < 76 && e.x < 680) {
              hitByFire = true;
            }
            if (hitByFire) {
              p.invulnTimer = 1.15;
              BunnyAudio.play('bonk');
              this.spawnParticles(p.x, p.y - 44, 'evil', 16);
              this.damagePlayer(1, s.activeSpeech ? null : 'HOT!! Scorched by Killer Bunny\'s FIRE! Stand back on the START PAD when he rounds the right corner, and dodge out of the way when he notices you!');
            }
          }
        }
      }

      // Enemy Projectiles update
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const pr = s.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;

        if (pr.life <= 0 || pr.x < 0 || pr.x > CANVAS_W || pr.y < 0 || pr.y > SCENE_H) {
          s.projectiles.splice(i, 1);
          continue;
        }

        // Reflected Slimeball or Dark Orb flying back into the Savannah Boss or Evil Bunny Boss!
        if (pr.reflected) {
          let hitBoss = false;
          for (let j = s.dungeonEnemies.length - 1; j >= 0; j--) {
            const e = s.dungeonEnemies[j];
            const isTall = e.type === 'savannah_boss' || e.type === 'evil_bunny_boss';
            const ey = isTall ? e.y - 84 : e.y - 44;
            const rad = isTall ? 72 : 38;
            if (Math.hypot(pr.x - e.x, pr.y - ey) < rad) {
              hitBoss = true;
              if (e.type === 'savannah_boss') {
                const alreadyFrozen = e.frozenTimer > 0;
                e.frozenTimer = 5.0;
                e.frozenHitsLeft = 2;
                e.state = 'chase';
                e.rangedSlime = false;
                e.hitFlash = 0.25;
                BunnyAudio.play('freeze');
                this.spawnParticles(e.x, e.y - 86, 'spark', 24);
                if (!alreadyFrozen) {
                  this.queueSpeech('player', 'BULLSEYE!! You reflected his Slimeball back and FROZE him solid!! Rush in and strike him with your Sword!');
                }
              } else if (e.type === 'evil_bunny_boss') {
                e.hp -= 1;
                e.stunTimer = 1.85;
                e.hitFlash = 0.28;
                e.state = 'chase';
                e.hopY = 0;
                BunnyAudio.play('enemy_hit');
                this.spawnParticles(e.x, e.y - 84, 'magic', 24);
                if (e.hp <= 0) {
                  this.markNightCloneDefeated(e);
                  s.projectiles.splice(i, 1);
                  s.dungeonEnemies.splice(j, 1);
                  BunnyAudio.play('enemy_die');
                  if (s.dungeonEnemies.length === 0) {
                    this.completeDungeonRoom(e.x, e.y);
                    return;
                  }
                  break;
                }
              }
              break;
            }
          }
          if (hitBoss) s.projectiles.splice(i, 1);
          continue;
        }

        if (Math.hypot(pr.x - p.x, pr.y - (p.y - 48)) < 38) {
          // Shield ONLY blocks/reflects projectiles coming from the direction you are FACING!
          const facingProj = Math.abs(pr.vx) > 20
            ? (pr.vx * p.facing < 0)
            : ((pr.x - p.x) * p.facing >= -14);
          const shieldBlocksProj = p.isBlocking && facingProj;

          // REFLECT SHIELD bounces Savannah Boss Slimeballs & Evil Bunny Dark Orbs right back!!
          if (shieldBlocksProj && pr.reflectable && s.inventory.includes('reflect_shield')) {
            pr.reflected = true;
            pr.life = 2.8;
            const bossTargets = s.dungeonEnemies.filter((en) => en.type === 'savannah_boss' || en.type === 'evil_bunny_boss');
            let targetBoss = null;
            let bestBossD = Infinity;
            for (const bt of bossTargets) {
              const bd = Math.hypot(bt.x - pr.x, bt.y - pr.y);
              if (bd < bestBossD) { bestBossD = bd; targetBoss = bt; }
            }
            if (targetBoss) {
              const dx = targetBoss.x - pr.x;
              const dy = (targetBoss.y - 84) - pr.y;
              const d = Math.max(1, Math.hypot(dx, dy));
              pr.vx = (dx / d) * 440;
              pr.vy = (dy / d) * 440;
            } else {
              pr.vx = -pr.vx * 1.6;
              pr.vy = -pr.vy * 1.6;
            }
            BunnyAudio.play('reflect');
            this.spawnParticles(p.x + p.facing * 26, p.y - 52, 'spark', 18);
            continue;
          }

          s.projectiles.splice(i, 1);
          // Boss boulders AND Apple Tree apples smash RIGHT THROUGH your Shield — you MUST dodge!
          if (shieldBlocksProj && !pr.fromBoss && !pr.pierceShield) {
            BunnyAudio.play('block');
            this.spawnParticles(p.x + p.facing * 24, p.y - 52, 'spark', 12);
          } else if (p.invulnTimer <= 0) {
            if (p.isBlocking && !facingProj && !pr.fromBoss && !pr.pierceShield) {
              BunnyAudio.play('bonk');
              this.spawnParticles(p.x - p.facing * 18, p.y - 52, 'evil', 12);
              if (!s.backstabWarned) {
                s.backstabWarned = true;
                this.queueSpeech('player', 'OUCH!! Hit from BEHIND! My Shield only blocks in front of me — I have to FACE the attacker!');
              }
            } else if (p.isBlocking && pr.pierceShield) {
              BunnyAudio.play('shield_break');
              this.spawnParticles(p.x + p.facing * 20, p.y - 52, 'evil', 12);
              if (!s.appleShieldWarned) {
                s.appleShieldWarned = true;
                this.queueSpeech('player', 'OUCH!! My Shield DOES NOT block these Apples — I have to DODGE and keep stabbing the Tree with my Sword!');
              }
            } else if (p.isBlocking && pr.fromBoss) {
              BunnyAudio.play('shield_break');
              this.spawnParticles(p.x + p.facing * 20, p.y - 52, 'evil', 14);
              if (!s.bossShieldWarned) {
                s.bossShieldWarned = true;
                this.queueSpeech('player', 'WHOA!! The Big Cave Monster\'s boulders smash RIGHT THROUGH my Shield — I have to DODGE!');
              }
            } else {
              BunnyAudio.play('bonk');
            }
            p.invulnTimer = 1.0;
            this.damagePlayer(1, null);
          }
        }
      }
    }

    resolveEnemyHitOnPlayer(enemy, dmg) {
      const s = this.state;
      const p = s.player;
      // You must FACE the attacker for your Shield to block — attacks from behind hit right through!
      const dx = enemy.x - p.x;
      const facingAttacker = Math.abs(dx) < 8 || (dx * p.facing > 0);
      // Big Cave Monster smashes through Shield, AND Short Bed Bugs go RIGHT THROUGH/UNDER your Shield!
      if (p.isBlocking && facingAttacker && enemy.type !== 'boss' && enemy.type !== 'bedbug') {
        if (enemy.type === 'savannah_boss' && s.inventory.includes('reflect_shield')) {
          // Even when the Savannah Lion Boss gets right up close, facing him with the Reflect Shield reflects his attack & FREEZES him!
          const alreadyFrozen = enemy.frozenTimer > 0;
          enemy.frozenTimer = 5.0;
          enemy.frozenHitsLeft = 2;
          enemy.state = 'chase';
          enemy.rangedSlime = false;
          enemy.hitFlash = 0.25;
          enemy.timer = 1.1;
          enemy.x = Math.max(100, Math.min(840, enemy.x - enemy.facing * 48));
          BunnyAudio.play('reflect');
          BunnyAudio.play('freeze');
          this.spawnParticles(p.x + p.facing * 26, p.y - 54, 'spark', 20);
          this.spawnParticles(enemy.x, enemy.y - 84, 'magic', 20);
          if (!alreadyFrozen && !s.activeSpeech) {
            this.queueSpeech('player', 'REFLECTED UP CLOSE!! Your Reflect Shield bounced the Lion Boss right back and FROZE him solid — strike him with your Sword!');
          }
          return;
        }
        BunnyAudio.play('block');
        this.spawnParticles(p.x + p.facing * 24, p.y - 52, 'spark', 16);
        if (enemy.type !== 'savannah_boss' && enemy.type !== 'dragon_boss') {
          enemy.stunTimer = 1.15;
        }
        if (enemy.type !== 'dragon_boss') {
          enemy.state = enemy.type === 'plant' ? 'idle' : 'chase';
          enemy.timer = 1.1;
          if (enemy.type !== 'plant') {
            enemy.x = Math.max(100, Math.min(840, enemy.x - enemy.facing * 42));
          }
        }
        return;
      }
      if (p.invulnTimer > 0) return;
      p.invulnTimer = 1.1;
      if (p.isBlocking && !facingAttacker && enemy.type !== 'boss' && enemy.type !== 'bedbug') {
        BunnyAudio.play('bonk');
        this.spawnParticles(p.x - p.facing * 18, p.y - 52, 'evil', 14);
        if (!s.backstabWarned) {
          s.backstabWarned = true;
          this.queueSpeech('player', 'OUCH!! Hit from BEHIND! My Shield only blocks in front of me — I have to FACE the attacker!');
        }
      } else if (p.isBlocking && enemy.type === 'bedbug') {
        BunnyAudio.play('shield_break');
        this.spawnParticles(p.x + p.facing * 20, p.y - 18, 'evil', 14);
        if (!s.bedbugShieldWarned) {
          s.bedbugShieldWarned = true;
          this.queueSpeech('player', 'YIKES!! Those Bed Bugs are SO SHORT they went right through/under my Shield!! I have to DODGE and slash them!');
        }
      } else if (p.isBlocking && enemy.type === 'boss') {
        BunnyAudio.play('shield_break');
        this.spawnParticles(p.x + p.facing * 20, p.y - 52, 'evil', 16);
        if (!s.bossShieldWarned) {
          s.bossShieldWarned = true;
          this.queueSpeech('player', 'OUCH!! The Big Cave Monster smashed RIGHT THROUGH my Shield! I have to DODGE his attacks!');
        }
      } else {
        BunnyAudio.play('bonk');
      }
      this.damagePlayer(dmg, null);
    }

    // ==================== CORE HELPERS ====================
    enterRoom(roomId, spawnX, spawnY) {
      const s = this.state;
      this.hoveredHotspot = null;
      this.hoveredEnemy = null;
      s.room = roomId;
      s.player.x = spawnX;
      s.player.y = spawnY;
      s.player.targetX = spawnX;
      s.player.targetY = spawnY;
      s.player.isWalking = false;
      s.player.isSprinting = false;
      s.player.sprintDustTimer = 0;
      s.player.pendingEnemy = null;
      s.player.blockToggle = false;
      s.bunny.x = spawnX + (spawnX > 480 ? 46 : -46);
      s.bunny.y = spawnY + 4;
      s.pendingAction = null;
      s.dungeonEnemies = [];
      s.projectiles = [];
      s.playerArrows = [];
      s.playerDarts = [];
      s.playerBoomerangs = [];
      s.playerWater = [];
      s.heartPickups = [];
      s.bowPickup = null;
      s.reflectShieldPickup = null;
      s.waterGunPickup = null;
      s.particles = [];

      const room = BunnyWorldData.getRoomData(roomId, s);
      BunnyAudio.setMood(room.mood);

      if (roomId === 'house' && !s.flags.bunnyCloned) {
        this.startCloningCutscene();
      } else if (BunnyWorldData.isDungeonRoom(roomId)) {
        this.spawnDungeonRoom(roomId);
      }
    }

    addItem(itemId) {
      if (!this.state.inventory.includes(itemId)) {
        this.state.inventory.push(itemId);
      }
    }

    removeItem(itemId) {
      this.state.inventory = this.state.inventory.filter((x) => x !== itemId);
      if (this.state.selectedItem === itemId) {
        this.state.selectedItem = null;
      }
    }

    triggerActionAnim() {
      this.state.player.actionAnim = 1.0;
    }

    damagePlayer(amount, message) {
      const s = this.state;
      s.hearts = Math.max(0, s.hearts - amount);
      s.damageFlash = 0.45;
      s.player.dizzy = 1.6;
      if (message) {
        this.queueSpeech('player', message);
      }
      if (s.hearts <= 0) {
        s.mode = 'fainted';
        s.projectiles = [];
        s.player.pendingEnemy = null;
      }
    }

    queueSpeech(speaker, text, onDone) {
      const duration = Math.max(2.1, Math.min(5.2, 1.3 + text.length * 0.048));
      this.state.speechQueue.push({ speaker, text, duration, elapsed: 0, onDone });
    }

    advanceSpeech() {
      const s = this.state;
      if (s.activeSpeech) {
        const cb = s.activeSpeech.onDone;
        s.activeSpeech = null;
        if (cb) cb();
      }
    }

    spawnParticles(x, y, kind, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 120;
        let color = '#ffd166';
        if (kind === 'sap') color = i % 2 === 0 ? '#ffb703' : '#fb8500';
        else if (kind === 'heart') color = '#ff4d6d';
        else if (kind === 'shell') color = '#fff5e4';
        else if (kind === 'dust') color = '#c7bfd9';
        else if (kind === 'evil') color = i % 2 === 0 ? '#ff0054' : '#7209b7';
        else if (kind === 'magic') color = ['#00f5d4', '#ff6b9d', '#ffd166', '#9b5de5'][i % 4];
        else if (kind === 'spark') color = '#72efdd';

        this.state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'heart' ? 50 : 60),
          life: 0.55 + Math.random() * 0.55,
          maxLife: 1.1,
          size: kind === 'heart' ? 10 : 4 + Math.random() * 4,
          color,
          kind
        });
      }
    }

    // ==================== INPUT & HIT-TESTING ====================
    bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
          y: ((e.clientY - rect.top) / rect.height) * CANVAS_H
        };
      };

      this.canvas.addEventListener('mousemove', (e) => {
        if (performance.now() - this._lastTouchTime < 500) return;
        this.mouse = getPos(e);
        this.updateHover();
      });

      this.canvas.addEventListener('mousedown', (e) => {
        if (performance.now() - this._lastTouchTime < 500) return;
        e.preventDefault();
        this.canvas.focus();
        if (!this.started) return;
        this.mouse = getPos(e);
        this.updateHover();
        const isRightClick = e.button === 2;
        // Word bubbles never auto-advance: Right-Click advances them everywhere!
        if (isRightClick && this.state.activeSpeech) {
          BunnyAudio.play('click');
          this.advanceSpeech();
          if (this.mouse.y < SCENE_H && BunnyWorldData.isDungeonRoom(this.state.room) && this.state.mode === 'play') {
            this.rightMouseHeld = true;
          }
          return;
        }
        if (isRightClick && this.mouse.y < SCENE_H && BunnyWorldData.isDungeonRoom(this.state.room) && this.state.mode === 'play') {
          this.rightMouseHeld = true;
          return;
        }
        this.handleClick(this.mouse.x, this.mouse.y, isRightClick);
      });

      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this._lastTouchTime = performance.now();
        this.isTouchDevice = true;
        BunnyAudio.init();
        if (!this.started) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        const pos = getPos(touch);
        this.mouse = pos;
        this.updateHover();

        // Tap-to-continue word bubbles on phone/tablet (tap inside the bubble, or anywhere during cutscenes/intro!)
        if (this.state.activeSpeech) {
          const r = this.speechBubbleRect;
          const inBubble = r && pos.x >= r.x - 16 && pos.x <= r.x + r.w + 16 && pos.y >= r.y - 16 && pos.y <= r.y + r.h + 16;
          const hittingSkipIntro = this.state.mode === 'intro' && pos.x >= 804 && pos.x <= 944 && pos.y >= 372 && pos.y <= 406;
          if (inBubble || (this.state.mode !== 'play' && !hittingSkipIntro)) {
            BunnyAudio.play('click');
            this.advanceSpeech();
            return;
          }
        }
        this.handleClick(pos.x, pos.y, false);
      }, { passive: false });

      this.canvas.addEventListener('touchend', (e) => {
        this._lastTouchTime = performance.now();
        if (e.touches.length === 0) {
          this.blockBtnHeld = false;
        }
      }, { passive: true });

      this.canvas.addEventListener('touchcancel', () => {
        this.blockBtnHeld = false;
      }, { passive: true });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 2) this.rightMouseHeld = false;
        this.blockBtnHeld = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      window.addEventListener('keydown', (e) => {
        const tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') {
          if (e.code === 'Escape') {
            const co = document.getElementById('cheat-overlay');
            if (co) co.classList.add('hidden');
            this.canvas.focus();
          }
          return;
        }
        if (!this.started) return;

        // Secret live keyboard cheat buffer (type any boss code like LIONBOSS or BUNNYBOSS anytime!)
        if (e.key && e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          this.cheatBuffer = (this.cheatBuffer + e.key.toUpperCase()).slice(-16);
          const liveCodes = ['CAVEBOSS', 'SLIDEBOSS', 'LIONBOSS', 'SAVANNAHBOSS', 'APPLETREE', 'FORESTBOSS', 'BEDBUGS', 'DRAGONBOSS', 'BUNNYBOSS', 'KILLERBUNNY', 'EVILBUNNY', 'GODHEAL'];
          for (const code of liveCodes) {
            if (this.cheatBuffer.endsWith(code)) {
              this.cheatBuffer = '';
              this.applyCheatCode(code);
              return;
            }
          }
        }

        this.keys[e.code] = true;
        if (BunnyWorldData.isDungeonRoom(this.state.room) && this.state.mode === 'play') {
          if (e.code === 'Space' || e.code === 'KeyF') {
            e.preventDefault();
            this.performSwordSlash();
            return;
          }
          if (e.code === 'KeyG') {
            e.preventDefault();
            this.shootWaterGun();
            return;
          }
          if (e.code === 'KeyT') {
            e.preventDefault();
            this.throwBoomerang();
            return;
          }
          if (e.code === 'KeyR') {
            e.preventDefault();
            if (this.state.room === 'forest_2' && this.state.inventory.includes('boomerang')) {
              this.throwBoomerang();
            } else {
              this.throwDart();
            }
            return;
          }
          if (e.code === 'KeyE' || e.code === 'KeyQ') {
            e.preventDefault();
            if (this.state.room === 'wb_2' && this.state.inventory.includes('water_gun')) {
              this.shootWaterGun();
            } else if (this.state.room === 'forest_2' && this.state.inventory.includes('boomerang')) {
              this.throwBoomerang();
            } else if (this.state.room === 'slide_4' && this.state.inventory.includes('dart')) {
              this.throwDart();
            } else {
              this.shootArrow();
            }
            return;
          }
        }
        if (e.code === 'Space' || e.code === 'Enter') {
          if (this.state.mode === 'fainted') {
            e.preventDefault();
            this.handleClick(480, 280, false);
            return;
          }
        } else if (e.code === 'Escape') {
          this.state.activeVerb = 'Walk to';
          this.state.selectedItem = null;
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
        this.rightMouseHeld = false;
        this.blockBtnHeld = false;
        this.touchBlockHeld = false;
        this.touchSprintHeld = false;
        this.touchMove = { x: 0, y: 0 };
      });
    }

    getAllSceneHotspots() {
      const s = this.state;
      const room = BunnyWorldData.getRoomData(s.room, s);
      const list = [...room.hotspots];
      if (s.bunny.visible && !BunnyWorldData.isDungeonRoom(s.room)) {
        list.push({
          id: 'companion_bunny',
          name: 'Baby Bunny',
          x: Math.round(s.bunny.x - 24),
          y: Math.round(s.bunny.y - 48),
          w: 48,
          h: 52,
          walkX: s.bunny.x + (s.player.x < s.bunny.x ? -45 : 45),
          walkY: s.bunny.y,
          defaultVerb: 'Talk to'
        });
      }
      return list;
    }

    updateHover() {
      const { x, y } = this.mouse;
      this.hoveredHotspot = null;
      this.hoveredEnemy = null;
      this.hoveredVerb = null;
      this.hoveredInv = null;

      if (y < SCENE_H) {
        // Check dungeon enemies first!
        if (BunnyWorldData.isDungeonRoom(this.state.room)) {
          for (const e of this.state.dungeonEnemies) {
            if (e.type === 'evil_bunny_boss') {
              // Keep Killer Bunny's click hitbox tight on his body so clicking the floor/pads to run never mis-triggers a slash!
              if (y >= 274) continue; // Clicking Second Pad or Start Pad always lets the player run to safety
              const radX = 30;
              const hTop = 88;
              const hBot = 4;
              if (x >= e.x - radX && x <= e.x + radX && y >= e.y - hTop && y <= e.y + hBot) {
                this.hoveredEnemy = e;
                return;
              }
              continue;
            }
            const isBigBoss = e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'apple_tree' || e.type === 'forest_boss' || e.type === 'dragon_boss';
            const radX = e.type === 'dragon_boss' ? 86 : isBigBoss ? 68 : (e.type === 'spider' || e.type === 'bedbug') ? 38 : 38;
            const hTop = e.type === 'dragon_boss' ? 150 : isBigBoss ? 174 : (e.type === 'spider' || e.type === 'bedbug') ? 44 : (e.type === 'slime' || e.type === 'hyena' || e.type === 'scorpion' || e.type === 'arctic_fox' || e.type === 'forest_mini') ? 74 : 105;
            if (x >= e.x - radX && x <= e.x + radX && y >= e.y - hTop && y <= e.y + 18) {
              this.hoveredEnemy = e;
              return;
            }
          }
        }
        const spots = this.getAllSceneHotspots();
        for (let i = spots.length - 1; i >= 0; i--) {
          const h = spots[i];
          if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
            this.hoveredHotspot = h;
            break;
          }
        }
      } else if (y >= UI_Y) {
        for (const vr of VERB_RECTS) {
          if (x >= vr.x && x <= vr.x + vr.w && y >= vr.y && y <= vr.y + vr.h) {
            this.hoveredVerb = vr.verb;
            break;
          }
        }
        for (const ir of INV_RECTS) {
          if (x >= ir.x && x <= ir.x + ir.w && y >= ir.y && y <= ir.y + ir.h) {
            const itemId = this.state.inventory[ir.slot];
            if (itemId) this.hoveredInv = itemId;
            break;
          }
        }
      }
    }

    handleClick(x, y, isRightClick) {
      const s = this.state;

      if (s.mode === 'intro') {
        if (!isRightClick && x >= 804 && x <= 944 && y >= 372 && y <= 406) {
          BunnyAudio.play('click');
          this.skipIntro();
          return;
        }
        if (isRightClick && s.activeSpeech) this.advanceSpeech();
        return;
      }

      if (s.mode === 'fainted') {
        if (x >= 240 && x <= 720 && y >= 110 && y <= 335) {
          s.hearts = s.maxHearts;
          s.player.stamina = s.player.maxStamina;
          s.player.staminaExhausted = false;
          s.player.staminaRegenDelay = 0;
          s.player.isSprinting = false;
          s.mode = 'play';
          BunnyAudio.play('heal');
          if (BunnyWorldData.isFinalLairRoom(s.room)) {
            this.enterRoom('savannah_village', 760, 362);
          } else if (BunnyWorldData.isWorkbenchDungeonRoom(s.room)) {
            this.enterRoom('house', 668, 348);
          } else if (BunnyWorldData.isForestDungeonRoom(s.room)) {
            this.enterRoom('forest', 688, 356);
          } else if (BunnyWorldData.isSavannahDungeonRoom(s.room)) {
            this.enterRoom('savannah_village', 665, 362);
          } else if (BunnyWorldData.isSlideDungeonRoom(s.room)) {
            this.enterRoom('playground', 492, 358);
          } else if (BunnyWorldData.isDungeonRoom(s.room)) {
            this.enterRoom('cave_deep', 120, 348);
          }
          this.spawnParticles(s.player.x, s.player.y - 70, 'heart', 8);
          this.queueSpeech('player', 'Whew! Power nap complete — back to 5/5 hearts! Ready to try again!');
        }
        return;
      }

      if (s.mode === 'victory') {
        if (s.activeSpeech) {
          if (isRightClick) this.advanceSpeech();
          return;
        }
        if (x >= 285 && x <= 465 && y >= 295 && y <= 345) {
          BunnyAudio.play('click');
          s.confetti = [];
          s.mode = 'play';
          return;
        }
        if (x >= 495 && x <= 675 && y >= 295 && y <= 345) {
          BunnyAudio.play('click');
          this.resetState(true);
          this.beginIntroCinematic();
          return;
        }
        return;
      }

      if (
        s.mode === 'clone_cutscene' ||
        s.mode === 'evil_cutscene' ||
        s.mode === 'giant_bunny_cutscene' ||
        s.mode === 'savannah_taunt_cutscene' ||
        s.mode === 'forest_taunt_cutscene' ||
        s.mode === 'workbench_taunt_cutscene' ||
        s.mode === 'final_lair_taunt_cutscene' ||
        s.mode === 'sleep_cutscene'
      ) {
        if (isRightClick && s.activeSpeech) this.advanceSpeech();
        return;
      }

      // Clicking the HUD Stamina Bar toggles Sprint on/off for mouse play!
      if (!isRightClick && s.mode === 'play' && x >= 12 && x <= 164 && y >= 52 && y <= 84) {
        if (!s.player.staminaExhausted) {
          s.player.sprintToggle = !s.player.sprintToggle;
        } else {
          s.player.sprintToggle = false;
        }
        BunnyAudio.play('click');
        return;
      }

      // Dungeon Quick Combat Buttons (WATER GUN + DART in Dragon Lair, or SLASH + RANGED + BLOCK!)
      if (BunnyWorldData.isDungeonRoom(s.room) && y >= 378 && y <= 414) {
        const hasWaterGun = s.inventory.includes('water_gun');
        const hasBoomerang = s.inventory.includes('boomerang');
        const hasDart = s.inventory.includes('dart');
        const hasBow = s.inventory.includes('bow');
        const dragonLayout = s.room === 'wb_2' && hasWaterGun && hasDart;
        const hasRanged = hasWaterGun || hasBoomerang || hasDart || hasBow;
        const handleBlockPress = () => {
          if (s.flags.shieldCursed) {
            this.blockBtnHeld = true;
          } else {
            s.player.blockToggle = !s.player.blockToggle;
          }
          BunnyAudio.play('click');
        };
        if (dragonLayout) {
          if (x >= 254 && x <= 394) {
            this.shootWaterGun();
            return;
          }
          if (x >= 410 && x <= 550) {
            this.throwDart();
            return;
          }
          if (x >= 566 && x <= 706) {
            handleBlockPress();
            return;
          }
        } else if (hasRanged) {
          if (x >= 254 && x <= 394) {
            this.performSwordSlash();
            return;
          }
          if (x >= 410 && x <= 550) {
            if (hasWaterGun && BunnyWorldData.isWorkbenchDungeonRoom(s.room)) {
              this.shootWaterGun();
            } else if (hasBoomerang && (BunnyWorldData.isForestDungeonRoom(s.room) || (!hasDart && !hasBow))) {
              this.throwBoomerang();
            } else if (hasDart && (BunnyWorldData.isSlideDungeonRoom(s.room) || !hasBow)) {
              this.throwDart();
            } else {
              this.shootArrow();
            }
            return;
          }
          if (x >= 566 && x <= 706) {
            handleBlockPress();
            return;
          }
        } else {
          if (x >= 332 && x <= 472) {
            this.performSwordSlash();
            return;
          }
          if (x >= 488 && x <= 628) {
            handleBlockPress();
            return;
          }
        }
      }

      // Clicking an Enemy in Dungeon -> if Water Gun/Boomerang/Dart/Bow selected, fire it! Otherwise run up & SLASH!
      if (this.hoveredEnemy) {
        if (s.selectedItem === 'water_gun') {
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
          this.shootWaterGun();
          return;
        }
        if (s.selectedItem === 'boomerang') {
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
          this.throwBoomerang();
          return;
        }
        if (s.selectedItem === 'dart') {
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
          this.throwDart();
          return;
        }
        if (s.selectedItem === 'bow') {
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
          this.shootArrow();
          return;
        }
        const e = this.hoveredEnemy;
        s.player.pendingEnemy = e.id;
        s.pendingAction = null;
        s.activeVerb = 'Walk to';
        s.selectedItem = null;
        const slashRange = (e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss') ? 115 : 88;
        if (Math.hypot(e.x - s.player.x, e.y - s.player.y) <= slashRange && s.player.slashCooldown <= 0) {
          s.player.facing = e.x >= s.player.x ? 1 : -1;
          s.player.pendingEnemy = null;
          this.performSwordSlash();
        }
        return;
      }

      if (isRightClick && s.activeSpeech) {
        this.advanceSpeech();
        return;
      }

      // Verb buttons
      if (this.hoveredVerb) {
        BunnyAudio.play('click');
        s.activeVerb = this.hoveredVerb;
        s.selectedItem = null;
        return;
      }

      // Inventory items
      if (this.hoveredInv) {
        BunnyAudio.play('click');
        const clickedItem = this.hoveredInv;
        const itemData = BunnyWorldData.ITEMS[clickedItem];
        const verb = isRightClick ? 'Look at' : s.activeVerb;

        if (verb === 'Look at') {
          this.queueSpeech('player', itemData.look);
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
          return;
        }

        if ((verb === 'Use' || verb === 'Give' || verb === 'Push') && s.selectedItem && s.selectedItem !== clickedItem) {
          BunnyWorldData.handleInventoryCombine(this, verb, s.selectedItem, clickedItem);
          s.selectedItem = null;
          s.activeVerb = 'Walk to';
          return;
        }

        if (verb === 'Give') {
          s.activeVerb = 'Give';
          s.selectedItem = clickedItem;
        } else {
          s.activeVerb = 'Use';
          s.selectedItem = clickedItem;
        }
        return;
      }

      // Scene click
      if (y < SCENE_H) {
        const room = BunnyWorldData.getRoomData(s.room, s);
        const wb = room.walkBounds;

        if (this.hoveredHotspot) {
          const target = this.hoveredHotspot;
          let verb = s.activeVerb;
          let itemId = s.selectedItem;

          if (isRightClick) {
            verb = target.defaultVerb || 'Look at';
            if (verb === 'Give' && target.id === 'clone_bunny' && s.inventory.includes('potion')) {
              itemId = 'potion';
            } else if ((verb === 'Give' || verb === 'Use') && (target.id === 'shopkeeper' || target.id === 'shop_shield') && s.inventory.includes('diamonds')) {
              itemId = 'diamonds';
            } else if (verb === 'Use' && (target.id === 'cave_bat' || target.id === 'palm_left' || target.id === 'palm_slide' || target.id === 'palm_sunny') && s.inventory.includes('sharp_iron')) {
              itemId = 'sharp_iron';
            } else {
              itemId = null;
            }
          }

          const destX = Math.max(wb.minX, Math.min(wb.maxX, target.walkX));
          const destY = Math.max(wb.minY, Math.min(wb.maxY, target.walkY));
          s.player.targetX = destX;
          s.player.targetY = destY;
          s.player.pendingEnemy = null;
          s.pendingAction = { verb, target, itemId };
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
        } else {
          let destX = Math.max(wb.minX, Math.min(wb.maxX, x));
          let destY = Math.max(wb.minY, Math.min(wb.maxY, y));
          if (s.room === 'evil_bunny_lair' && destY > 272) {
            destX = Math.max(422, Math.min(538, destX));
          }
          s.player.targetX = destX;
          s.player.targetY = destY;
          s.player.pendingEnemy = null;
          s.pendingAction = null;
          s.activeVerb = 'Walk to';
          s.selectedItem = null;
        }
      }
    }

    // ==================== UPDATE LOOP ====================
    clampLairPos(nx, ny, curX, curY) {
      if (this.state.room !== 'evil_bunny_lair') {
        return { x: nx, y: ny };
      }
      // 3-Platform Arena bounds (cleanly above the bottom combat buttons!):
      // Big Platform: x in [214..746], y in [158..272]
      // Little Platform 2 & Little Platform 1: x in [422..538], y in [272..356]
      const yClamped = Math.max(158, Math.min(356, ny));
      if (yClamped <= 272) {
        return { x: Math.max(214, Math.min(746, nx)), y: yClamped };
      }
      // On or entering Little Platform 2 / Start Pad
      if (curY <= 272 && (nx < 422 || nx > 538)) {
        const slideDir = nx < 422 ? 1 : -1;
        return { x: Math.max(214, Math.min(746, curX + slideDir * 4)), y: 272 };
      }
      return { x: Math.max(422, Math.min(538, nx)), y: yClamped };
    }

    wantsToSprint() {
      return Boolean(this.keys.KeyC || this.keys.KeyZ || this.touchSprintHeld || this.state.player.sprintToggle);
    }

    canPlayerSprint() {
      const p = this.state.player;
      return this.wantsToSprint() && !p.isBlocking && !p.staminaExhausted && p.stamina > 0;
    }

    updatePlayerStamina(dt, didSprint) {
      const p = this.state.player;
      p.isSprinting = didSprint;
      if (didSprint) {
        p.stamina = Math.max(0, p.stamina - 36 * dt);
        p.staminaRegenDelay = 0.45;
        p.sprintDustTimer -= dt;
        if (p.sprintDustTimer <= 0) {
          p.sprintDustTimer = 0.08;
          this.spawnParticles(p.x - p.facing * 14, p.y - 6, 'dust', 2);
        }
        if (p.stamina <= 0) {
          p.stamina = 0;
          p.staminaExhausted = true;
          p.staminaRegenDelay = 0.65;
          p.sprintToggle = false;
        }
      } else {
        p.sprintDustTimer = 0;
        if (p.staminaRegenDelay > 0) {
          p.staminaRegenDelay = Math.max(0, p.staminaRegenDelay - dt);
        } else if (p.stamina < p.maxStamina) {
          p.stamina = Math.min(p.maxStamina, p.stamina + 28 * dt);
          if (p.staminaExhausted && p.stamina >= 30) {
            p.staminaExhausted = false;
          }
        }
      }
    }

    updatePlayerMovement(dt) {
      const s = this.state;
      const p = s.player;
      const inDungeon = BunnyWorldData.isDungeonRoom(s.room);

      // Update Shield Block state first so blocking immediately overrides sprinting!
      if (inDungeon && s.mode === 'play') {
        if (s.flags.shieldCursed) {
          p.blockToggle = false;
          p.isBlocking = Boolean(
            s.inventory.includes('shield') &&
            (this.rightMouseHeld || this.blockBtnHeld || this.touchBlockHeld || this.keys.ShiftLeft || this.keys.ShiftRight || this.keys.KeyB)
          );
        } else {
          p.isBlocking = Boolean(
            s.inventory.includes('shield') &&
            (this.rightMouseHeld || this.blockBtnHeld || this.touchBlockHeld || this.keys.ShiftLeft || this.keys.ShiftRight || this.keys.KeyB || p.blockToggle)
          );
        }
      } else {
        p.isBlocking = false;
      }

      let kx = 0;
      let ky = 0;
      if (s.mode === 'play') {
        if (this.keys.KeyA || this.keys.ArrowLeft) kx -= 1;
        if (this.keys.KeyD || this.keys.ArrowRight) kx += 1;
        if (this.keys.KeyW || this.keys.ArrowUp) ky -= 1;
        if (this.keys.KeyS || this.keys.ArrowDown) ky += 1;
        if (Math.hypot(this.touchMove.x, this.touchMove.y) > 0.14) {
          kx += this.touchMove.x;
          ky += this.touchMove.y;
        }
      }

      let didSprint = false;
      if (kx !== 0 || ky !== 0) {
        const sprinting = this.canPlayerSprint();
        const moveSpeed = p.isBlocking ? 125 : sprinting ? 370 : 225;
        const len = Math.hypot(kx, ky);
        const room = BunnyWorldData.getRoomData(s.room, s);
        const wb = room.walkBounds;
        const nx = Math.max(wb.minX, Math.min(wb.maxX, p.x + (kx / len) * moveSpeed * dt));
        const ny = Math.max(wb.minY, Math.min(wb.maxY, p.y + (ky / len) * moveSpeed * dt));
        const clamped = this.clampLairPos(nx, ny, p.x, p.y);
        const moved = Math.hypot(clamped.x - p.x, clamped.y - p.y) > 0.25;
        p.x = clamped.x;
        p.y = clamped.y;
        p.targetX = p.x;
        p.targetY = p.y;
        p.pendingEnemy = null;
        s.pendingAction = null;
        if (kx !== 0) p.facing = kx > 0 ? 1 : -1;
        p.isWalking = true;
        p.walkPhase += dt * (sprinting ? 21 : 13);
        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = sprinting ? 0.16 : 0.24;
          BunnyAudio.play('step');
        }
        didSprint = sprinting && moved;
      } else {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 4) {
          const sprinting = this.canPlayerSprint();
          const speed = p.isBlocking ? 130 : sprinting ? 370 : 225;
          const step = Math.min(dist, speed * dt);
          const clamped = this.clampLairPos(p.x + (dx / dist) * step, p.y + (dy / dist) * step, p.x, p.y);
          const moved = Math.hypot(clamped.x - p.x, clamped.y - p.y) > 0.25;
          p.x = clamped.x;
          p.y = clamped.y;
          if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
          p.isWalking = true;
          p.walkPhase += dt * (sprinting ? 21 : 13);
          p.stepTimer -= dt;
          if (p.stepTimer <= 0) {
            p.stepTimer = sprinting ? 0.16 : 0.24;
            BunnyAudio.play('step');
          }
          didSprint = sprinting && moved;
        } else {
          p.x = p.targetX;
          p.y = p.targetY;
          p.isWalking = false;

          if (s.pendingAction && s.mode === 'play') {
            const act = s.pendingAction;
            s.pendingAction = null;
            const targetCenterX = act.target.x + act.target.w / 2;
            if (Math.abs(targetCenterX - p.x) > 8) {
              p.facing = targetCenterX > p.x ? 1 : -1;
            }
            BunnyWorldData.handleInteraction(this, act.verb, act.target, act.itemId);
          }
        }
      }

      this.updatePlayerStamina(dt, didSprint);
      if (p.actionAnim > 0) p.actionAnim = Math.max(0, p.actionAnim - dt * 3.2);
      if (p.dizzy > 0) p.dizzy = Math.max(0, p.dizzy - dt);
    }

    updateBunnyFollower(dt) {
      const s = this.state;
      if (!s.bunny.visible || s.mode === 'intro' || s.mode === 'clone_cutscene') return;

      const desiredX = s.player.x - s.player.facing * 54;
      const desiredY = s.player.y + 4;
      const dx = desiredX - s.bunny.x;
      const dy = desiredY - s.bunny.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 14) {
        const speed = Math.min(205, 85 + dist * 1.4);
        s.bunny.x += (dx / dist) * speed * dt;
        s.bunny.y += (dy / dist) * speed * dt;
        if (Math.abs(dx) > 2) s.bunny.facing = dx > 0 ? 1 : -1;
        const prevSin = Math.sin(s.bunny.hopPhase);
        s.bunny.hopPhase += dt * 12.5;
        s.bunny.hopHeight = Math.abs(Math.sin(s.bunny.hopPhase)) * 18;
        if (prevSin < 0 && Math.sin(s.bunny.hopPhase) >= 0 && Math.random() < 0.25) {
          BunnyAudio.play('hop');
        }
      } else {
        s.bunny.hopHeight = Math.max(0, s.bunny.hopHeight - dt * 90);
        s.bunny.facing = s.player.x >= s.bunny.x ? 1 : -1;
      }
    }

    updateCloneBunny(dt) {
      const s = this.state;
      if (!s.flags.bunnyCloned || s.mode === 'clone_cutscene' || s.mode === 'evil_cutscene') return;
      if (s.room !== 'house' && !(s.room === 'evil_bunny_lair' && s.flags.evilBunnyDefeated)) return;
      if (s.flags.evilBunnySpawned && !s.flags.evilBunnyDefeated) return;

      const cb = s.cloneBunny;
      const cured = s.flags.evilBunnyDefeated;
      const speedMult = cured ? 0.55 : 1.35;
      cb.x += cb.vx * speedMult * dt;
      if (cb.x < 210) {
        cb.x = 210;
        cb.vx = Math.abs(cb.vx);
      } else if (cb.x > 520) {
        cb.x = 520;
        cb.vx = -Math.abs(cb.vx);
      }
      cb.facing = cb.vx >= 0 ? 1 : -1;
      cb.hopPhase += dt * (cured ? 7 : 15);
      cb.hopHeight = Math.abs(Math.sin(cb.hopPhase)) * (cured ? 12 : 24);
    }

    update(dt) {
      const s = this.state;
      this.time += dt;

      for (const k of Object.keys(s.treeShake)) {
        if (s.treeShake[k] > 0) s.treeShake[k] = Math.max(0, s.treeShake[k] - dt * 1.9);
      }
      if (s.damageFlash > 0) s.damageFlash = Math.max(0, s.damageFlash - dt);
      if (this.started) {
        s.dayNightTime = ((s.dayNightTime !== undefined ? s.dayNightTime : 240) + dt) % 600;
      }
      if (s.clonerFlash > 0) s.clonerFlash = Math.max(0, s.clonerFlash - dt);
      if (s.batSwoop > 0) s.batSwoop = Math.max(0, s.batSwoop - dt * 1.4);
      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt);

      if (s.minecartMoving) {
        s.minecartX -= 380 * dt;
        if (s.minecartX <= 284) {
          s.minecartX = 284;
          s.minecartMoving = false;
          this.spawnParticles(242, 286, 'spark', 16);
          this.spawnParticles(574, 304, 'dust', 12);
        }
      }

      if (!s.activeSpeech && s.speechQueue.length > 0) {
        s.activeSpeech = s.speechQueue.shift();
        if (
          s.activeSpeech.speaker === 'player' ||
          s.activeSpeech.speaker === 'bat' ||
          s.activeSpeech.speaker === 'shopkeeper' ||
          s.activeSpeech.speaker === 'elder'
        ) {
          BunnyAudio.play('talk');
        }
      }
      // Word bubbles stay visible until the player right-clicks to continue!
      if (s.activeSpeech) {
        s.activeSpeech.elapsed += dt;
      }

      if (s.mode === 'intro') {
        this.updateIntro(dt);
      } else if (s.mode === 'clone_cutscene') {
        this.updateCloneCutscene(dt);
      } else if (s.mode === 'evil_cutscene') {
        this.updateEvilCutscene(dt);
      } else if (s.mode === 'giant_bunny_cutscene') {
        this.updateGiantBunnyCutscene(dt);
      } else if (s.mode === 'savannah_taunt_cutscene') {
        this.updateSavannahTauntCutscene(dt);
      } else if (s.mode === 'forest_taunt_cutscene') {
        this.updateForestTauntCutscene(dt);
      } else if (s.mode === 'workbench_taunt_cutscene') {
        this.updateWorkbenchTauntCutscene(dt);
      } else if (s.mode === 'final_lair_taunt_cutscene') {
        this.updateFinalLairTauntCutscene(dt);
      } else if (s.mode === 'sleep_cutscene') {
        this.updateSleepBedCutscene(dt);
      } else if (s.mode === 'play' || s.mode === 'victory') {
        this.updatePlayerMovement(dt);
        this.updateDungeonCombat(dt);
        this.updateBunnyFollower(dt);
        this.updateCloneBunny(dt);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.kind === 'heart' ? -15 : 220) * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.confetti.length > 0) {
        for (const c of s.confetti) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += dt * 4;
          if (c.y > SCENE_H + 10) {
            c.y = -12;
            c.x = Math.random() * CANVAS_W;
          }
        }
      }
    }

    // ==================== RENDER LOOP ====================
    render() {
      const ctx = this.ctx;
      const s = this.state;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, CANVAS_W, SCENE_H);
      ctx.clip();
      if (s.screenShake > 0) {
        const mag = s.screenShake * 10;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      if (s.room === 'playground') {
        BunnyArt.drawPlaygroundRoom(ctx, s, this.time);
      } else if (s.room === 'shop') {
        BunnyArt.drawShopRoom(ctx, s, this.time);
      } else if (s.room === 'house') {
        BunnyArt.drawHouseRoom(ctx, s, this.time);
      } else if (s.room === 'cave_outer') {
        BunnyArt.drawOuterCaveRoom(ctx, s, this.time);
      } else if (s.room === 'cave_deep') {
        BunnyArt.drawDeepCaveRoom(ctx, s, this.time);
      } else if (s.room === 'savannah') {
        BunnyArt.drawSavannahRoom(ctx, s, this.time);
      } else if (s.room === 'savannah_village') {
        BunnyArt.drawSavannahVillageRoom(ctx, s, this.time);
      } else if (s.room === 'forest') {
        BunnyArt.drawForestRoom(ctx, s, this.time);
      } else if (BunnyWorldData.isFinalLairRoom(s.room)) {
        BunnyArt.drawEvilBunnyLairRoom(ctx, s, this.time);
      } else if (BunnyWorldData.isWorkbenchDungeonRoom(s.room)) {
        BunnyArt.drawWorkbenchDungeonRoom(ctx, s, this.time);
      } else if (BunnyWorldData.isForestDungeonRoom(s.room)) {
        BunnyArt.drawForestDungeonRoom(ctx, s, this.time);
      } else if (BunnyWorldData.isSavannahDungeonRoom(s.room)) {
        BunnyArt.drawSavannahDungeonRoom(ctx, s, this.time);
      } else if (BunnyWorldData.isSlideDungeonRoom(s.room)) {
        BunnyArt.drawSlideDungeonRoom(ctx, s, this.time);
      } else {
        BunnyArt.drawDungeonRoom(ctx, s, this.time);
      }

      // Hotspot hover outline
      if (s.mode === 'play' && this.hoveredHotspot) {
        const h = this.hoveredHotspot;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        BunnyArt.roundRect(ctx, h.x, h.y, h.w, h.h, 8);
        ctx.stroke();
        ctx.restore();
      }

      // Intro sliding egg
      if (s.mode === 'intro' && s.intro.eggVisible) {
        BunnyArt.drawEgg(ctx, s.intro.eggX, s.intro.eggY, { rot: s.intro.eggRot, cracked: false });
      }

      // Heart pickups & Bow pickup on dungeon floor
      for (const hp of s.heartPickups) {
        BunnyArt.drawHeartPickup(ctx, hp.x, hp.y, this.time);
      }
      if (s.bowPickup && s.room === 'dungeon_spider') {
        BunnyArt.drawBowPickup(ctx, s.bowPickup.x, s.bowPickup.y, this.time);
      }
      if (s.reflectShieldPickup && s.room === 'savannah_fox') {
        BunnyArt.drawReflectShieldPickup(ctx, s.reflectShieldPickup.x, s.reflectShieldPickup.y, this.time, s.reflectShieldPickup.falling);
      }
      if (s.waterGunPickup && s.room === 'wb_1') {
        BunnyArt.drawWaterGunPickup(ctx, s.waterGunPickup.x, s.waterGunPickup.y, this.time);
      }

      // Depth-sorted Characters + Dungeon Enemies!
      const actors = [];
      const hasSword = s.inventory.includes('sword');
      const hasShield = s.inventory.includes('shield') || s.inventory.includes('reflect_shield');
      const hasReflectShield = s.inventory.includes('reflect_shield');

      if (s.mode !== 'sleep_cutscene') {
        actors.push({
          y: s.player.y,
          draw: () => {
            if (s.player.isSprinting) {
              ctx.save();
              ctx.strokeStyle = 'rgba(114, 239, 221, 0.72)';
              ctx.lineWidth = 2.4;
              ctx.lineCap = 'round';
              const dir = -s.player.facing;
              for (let i = 0; i < 3; i++) {
                const sy = s.player.y - 24 - i * 20;
                const phase = ((this.time * 9 + i * 0.37) % 1);
                const sx = s.player.x + dir * (14 + phase * 18);
                ctx.globalAlpha = 0.85 - phase * 0.6;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(sx + dir * (22 - i * 3), sy);
                ctx.stroke();
              }
              ctx.restore();
            }
            BunnyArt.drawGrownup(ctx, s.player.x, s.player.y, {
              facing: s.player.facing,
              walkPhase: s.player.walkPhase,
              isWalking: s.player.isWalking,
              isTalking: s.activeSpeech && s.activeSpeech.speaker === 'player',
              actionAnim: s.player.actionAnim,
              dizzy: s.player.dizzy,
              hasSword,
              hasShield,
              hasReflectShield,
              shieldCursed: s.flags.shieldCursed,
              slashAnim: s.player.slashAnim,
              isBlocking: s.player.isBlocking,
              time: this.time
            });
          }
        });
      }

      if (s.bunny.visible) {
        actors.push({
          y: s.bunny.y,
          draw: () =>
            BunnyArt.drawBunny(ctx, s.bunny.x, s.bunny.y, {
              facing: s.bunny.facing,
              hopHeight: s.bunny.hopHeight,
              time: this.time,
              isClone: false,
              isTalking: s.activeSpeech && s.activeSpeech.speaker === 'bunny'
            })
        });
      }

      const showCloneInRoom =
        s.flags.bunnyCloned &&
        ((s.room === 'house' && (!s.flags.evilBunnySpawned || s.flags.evilBunnyDefeated)) ||
          (s.room === 'house' && s.mode === 'evil_cutscene') ||
          (s.room === 'evil_bunny_lair' && s.flags.evilBunnyDefeated));

      if (showCloneInRoom) {
        actors.push({
          y: s.cloneBunny.y,
          draw: () =>
            BunnyArt.drawBunny(ctx, s.cloneBunny.x, s.cloneBunny.y, {
              facing: s.cloneBunny.facing,
              hopHeight: s.cloneBunny.hopHeight,
              time: this.time,
              isClone: true,
              isEvil: s.cloneBunny.isEvil,
              isCured: s.flags.evilBunnyDefeated,
              isTalking: s.activeSpeech && s.activeSpeech.speaker === 'clone'
            })
        });
      }

      if (s.giantBunny && s.giantBunny.visible && (s.room === 'dungeon_3' || s.room === 'slide_4' || s.room === 'savannah_3' || s.room === 'forest_2' || s.room === 'wb_2')) {
        actors.push({
          y: s.giantBunny.y,
          draw: () =>
            BunnyArt.drawGiantAngryBunny(ctx, s.giantBunny.x, s.giantBunny.y, {
              facing: s.giantBunny.facing,
              hopHeight: s.giantBunny.hopHeight,
              scale: s.giantBunny.scale,
              time: this.time,
              isTalking: s.activeSpeech && s.activeSpeech.speaker === 'giant_bunny'
            })
        });
      }

      for (const e of s.dungeonEnemies) {
        actors.push({
          y: e.y,
          draw: () => {
            if (e.isNightClone) {
              ctx.save();
              const pulse = 0.85 + Math.sin(this.time * 7 + e.x * 0.05) * 0.15;
              const isBossType = e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'forest_boss' || e.type === 'dragon_boss' || e.type === 'evil_bunny_boss' || e.type === 'apple_tree';
              const rx = isBossType ? 54 : 30;
              const ry = isBossType ? 15 : 9;
              const cg = ctx.createRadialGradient(e.x, e.y + 2, 4, e.x, e.y + 2, rx * pulse);
              cg.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
              cg.addColorStop(0.65, 'rgba(56, 189, 248, 0.24)');
              cg.addColorStop(1, 'rgba(34, 211, 238, 0)');
              ctx.fillStyle = cg;
              ctx.beginPath();
              ctx.ellipse(e.x, e.y + 2, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.ellipse(e.x, e.y + 2, rx * 0.82 * pulse, ry * 0.82 * pulse, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.filter = 'drop-shadow(0 0 6px rgba(34, 211, 238, 0.85)) hue-rotate(12deg) saturate(1.15)';
            }
            if (e.type === 'plant') BunnyArt.drawPlantEnemy(ctx, e, this.time);
            else if (e.type === 'werewolf') BunnyArt.drawWerewolfEnemy(ctx, e, this.time);
            else if (e.type === 'spider') BunnyArt.drawSpiderEnemy(ctx, e, this.time);
            else if (e.type === 'zombie') BunnyArt.drawZombieEnemy(ctx, e, this.time);
            else if (e.type === 'skeleton') BunnyArt.drawSkeletonEnemy(ctx, e, this.time);
            else if (e.type === 'slime') BunnyArt.drawSlimeBossEnemy(ctx, e, this.time);
            else if (e.type === 'slide_boss') BunnyArt.drawSlideBoss(ctx, e, this.time);
            else if (e.type === 'hyena') BunnyArt.drawHyenaEnemy(ctx, e, this.time);
            else if (e.type === 'scorpion') BunnyArt.drawScorpionEnemy(ctx, e, this.time);
            else if (e.type === 'arctic_fox') BunnyArt.drawArcticFoxEnemy(ctx, e, this.time);
            else if (e.type === 'savannah_boss') BunnyArt.drawSavannahBoss(ctx, e, this.time);
            else if (e.type === 'apple_tree') BunnyArt.drawAppleTreeEnemy(ctx, e, this.time);
            else if (e.type === 'forest_mini') BunnyArt.drawForestMiniEnemy(ctx, e, this.time);
            else if (e.type === 'forest_boss') BunnyArt.drawForestBoss(ctx, e, this.time);
            else if (e.type === 'bedbug') BunnyArt.drawBedbugEnemy(ctx, e, this.time);
            else if (e.type === 'dragon_boss') BunnyArt.drawDragonBoss(ctx, e, this.time);
            else if (e.type === 'evil_bunny_boss') BunnyArt.drawEvilBunnyBoss(ctx, e, this.time);
            else BunnyArt.drawCaveMonsterBoss(ctx, e, this.time);
            if (e.isNightClone) {
              ctx.restore();
              ctx.save();
              ctx.font = 'bold 9.5px Trebuchet MS';
              ctx.textAlign = 'center';
              const tagY = e.y + 16;
              ctx.fillStyle = 'rgba(8, 47, 73, 0.88)';
              BunnyArt.roundRect(ctx, e.x - 24, tagY - 9, 48, 14, 5);
              ctx.fill();
              ctx.strokeStyle = '#22d3ee';
              ctx.lineWidth = 1.3;
              ctx.stroke();
              ctx.fillStyle = '#a5f3fc';
              ctx.fillText('CLONE', e.x, tagY + 1);
              ctx.restore();
            }
          }
        });
      }

      actors.sort((a, b) => a.y - b.y);
      actors.forEach((a) => a.draw());

      // Enemy projectiles, Player Arrows, & Player Darts!
      for (const pr of s.projectiles) {
        BunnyArt.drawProjectile(ctx, pr, this.time);
      }
      for (const ar of s.playerArrows) {
        BunnyArt.drawArrowProjectile(ctx, ar, this.time);
      }
      for (const dr of s.playerDarts) {
        BunnyArt.drawDartProjectile(ctx, dr);
      }
      for (const bm of s.playerBoomerangs) {
        BunnyArt.drawBoomerangProjectile(ctx, bm, this.time);
      }
      for (const wj of s.playerWater) {
        BunnyArt.drawWaterProjectile(ctx, wj, this.time);
      }

      // Particles
      for (const pt of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.kind === 'heart') {
          BunnyArt.drawHeart(ctx, pt.x, pt.y, pt.size, true);
        } else {
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = BunnyArt.INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Confetti
      if (s.mode === 'victory') {
        for (const c of s.confetti) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.65);
          ctx.restore();
        }
      }

      if (s.damageFlash > 0) {
        ctx.fillStyle = `rgba(255, 50, 80, ${s.damageFlash * 0.55})`;
        ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
      }

      if (BunnyArt.drawNightActorAtmosphere) {
        BunnyArt.drawNightActorAtmosphere(ctx, s, this.time);
      }

      if (s.activeSpeech) {
        this.renderSpeech(ctx, s.activeSpeech);
      } else {
        this.speechBubbleRect = null;
      }

      this.renderTopHud(ctx);

      // Dungeon Combat Quick-Action Buttons + Boss HP Bar (supports Dual Night Clone Bosses!)
      if (BunnyWorldData.isDungeonRoom(s.room) && s.mode === 'play') {
        const isBossEnt = (e) => e.type === 'boss' || e.type === 'slide_boss' || e.type === 'savannah_boss' || e.type === 'forest_boss' || e.type === 'dragon_boss' || e.type === 'evil_bunny_boss';
        const bosses = s.dungeonEnemies.filter(isBossEnt);
        const boss = bosses.find((b) => !b.isNightClone) || bosses[0];
        const cloneBoss = bosses.find((b) => b.isNightClone && b !== boss);
        if (boss) {
          ctx.save();
          ctx.fillStyle = 'rgba(20, 8, 28, 0.88)';
          ctx.strokeStyle = boss.isNightClone ? '#22d3ee' : boss.type === 'evil_bunny_boss' ? '#e879f9' : boss.type === 'dragon_boss' ? '#38bdf8' : boss.type === 'forest_boss' ? '#4ade80' : boss.type === 'savannah_boss' ? '#fbbf24' : boss.type === 'slide_boss' ? '#ffd166' : '#ff0054';
          ctx.lineWidth = 2.5;
          BunnyArt.roundRect(ctx, 170, 12, 390, 34, 9);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = boss.isNightClone ? '#06b6d4' : boss.type === 'evil_bunny_boss' ? '#c026d3' : boss.type === 'dragon_boss' ? '#ea580c' : boss.type === 'forest_boss' ? '#22c55e' : boss.type === 'savannah_boss' ? '#f59e0b' : boss.type === 'slide_boss' ? '#f4a261' : '#ff4d6d';
          BunnyArt.roundRect(ctx, 182, 26, Math.max(0, (366 * boss.hp) / boss.maxHp), 12, 5);
          ctx.fill();
          ctx.fillStyle = boss.isNightClone ? '#a5f3fc' : '#ffd166';
          ctx.font = 'bold 11px Trebuchet MS';
          ctx.textAlign = 'center';
          const prefix = boss.isNightClone ? 'CLONE: ' : '';
          const bTitle = prefix + (boss.type === 'evil_bunny_boss'
            ? `KILLER BUNNY BOSS  (Hits Left: ${boss.hp} / ${boss.maxHp} — Slash from Middle!)`
            : boss.type === 'dragon_boss'
              ? `FLYING DRAGON BOSS  (${boss.hp} / ${boss.maxHp} HP — Freeze then 1 Dart!)`
              : boss.type === 'forest_boss'
                ? `ROLLING FOREST BOSS  (Waves Left: ${boss.hp} / ${boss.maxHp})`
                : boss.type === 'savannah_boss'
                  ? `THE SAVANNAH LION BOSS  (${boss.hp} / ${boss.maxHp} HP)`
                  : boss.type === 'slide_boss'
                    ? `THE SLIDE BOSS  (${boss.hp} / ${boss.maxHp} HP)`
                    : `BIG CAVE MONSTER  (${boss.hp} / ${boss.maxHp} HP)`);
          ctx.fillText(bTitle, 365, 23);

          // Second Cyan Boss Bar when the Night Clone Boss is also active!
          if (cloneBoss) {
            ctx.fillStyle = 'rgba(8, 28, 44, 0.88)';
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            BunnyArt.roundRect(ctx, 200, 50, 330, 22, 7);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#06b6d4';
            BunnyArt.roundRect(ctx, 210, 61, Math.max(0, (310 * cloneBoss.hp) / cloneBoss.maxHp), 7, 3.5);
            ctx.fill();
            ctx.fillStyle = '#a5f3fc';
            ctx.font = 'bold 9.5px Trebuchet MS';
            ctx.fillText(`NIGHT CLONE  (${cloneBoss.hp} / ${cloneBoss.maxHp} HP — Vanishes at Daytime!)`, 365, 59);
          }
          ctx.restore();
        }

        // Quick-click WATER GUN/DART (in Dragon Lair) or SLASH, SHOOT/DART/BOOMERANG, and BLOCK / HOLD BLOCK buttons!
        ctx.save();
        const hasWaterGun = s.inventory.includes('water_gun');
        const hasBoomerang = s.inventory.includes('boomerang');
        const hasDart = s.inventory.includes('dart');
        const hasBow = s.inventory.includes('bow');
        const dragonLayout = s.room === 'wb_2' && hasWaterGun && hasDart;
        const hasRanged = hasWaterGun || hasBoomerang || hasDart || hasBow;
        const useWaterBtn = hasWaterGun && BunnyWorldData.isWorkbenchDungeonRoom(s.room);
        const useBoomerangBtn = !useWaterBtn && hasBoomerang && (BunnyWorldData.isForestDungeonRoom(s.room) || (!hasDart && !hasBow));
        const useDartBtn = !useWaterBtn && !useBoomerangBtn && hasDart && (BunnyWorldData.isSlideDungeonRoom(s.room) || !hasBow);
        const blockLabel = s.player.isBlocking
          ? '🛡 BLOCKING!'
          : s.flags.shieldCursed
            ? '🛡 HOLD BLOCK'
            : '🛡 BLOCK (Shift)';
        ctx.font = 'bold 13px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.lineWidth = 2;

        if (dragonLayout) {
          ctx.fillStyle = s.player.waterCooldown > 0 ? '#7dd3fc' : '#0284c7';
          ctx.strokeStyle = '#bae6fd';
          BunnyArt.roundRect(ctx, 254, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText('🔫 WATER GUN (G)', 324, 401);

          ctx.fillStyle = s.player.dartCooldown > 0 ? '#80ed99' : '#e63946';
          ctx.strokeStyle = '#ffd166';
          BunnyArt.roundRect(ctx, 410, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText('🎯 DART (R)', 480, 401);

          ctx.fillStyle = s.player.isBlocking ? '#48cae4' : '#2563eb';
          ctx.strokeStyle = s.player.isBlocking ? '#ffffff' : s.flags.shieldCursed ? '#ff6b9d' : '#ffd166';
          BunnyArt.roundRect(ctx, 566, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText(blockLabel, 636, 401);
        } else if (hasRanged) {
          ctx.fillStyle = s.player.slashAnim > 0 ? '#72efdd' : '#e63946';
          ctx.strokeStyle = '#ffd166';
          BunnyArt.roundRect(ctx, 254, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText('⚔ SLASH (Space)', 324, 401);

          ctx.fillStyle = (useWaterBtn ? s.player.waterCooldown : useBoomerangBtn ? s.player.boomerangCooldown : useDartBtn ? s.player.dartCooldown : s.player.arrowCooldown) > 0
            ? '#80ed99'
            : (useWaterBtn ? '#0284c7' : useBoomerangBtn ? '#15803d' : useDartBtn ? '#e63946' : '#d97706');
          ctx.strokeStyle = '#ffd166';
          BunnyArt.roundRect(ctx, 410, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText(useWaterBtn ? '🔫 WATER GUN (G)' : useBoomerangBtn ? '🪃 BOOMERANG (T)' : useDartBtn ? '🎯 DART (R)' : '🏹 SHOOT (E)', 480, 401);

          ctx.fillStyle = s.player.isBlocking ? '#48cae4' : '#2563eb';
          ctx.strokeStyle = s.player.isBlocking ? '#ffffff' : s.flags.shieldCursed ? '#ff6b9d' : '#ffd166';
          BunnyArt.roundRect(ctx, 566, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText(blockLabel, 636, 401);
        } else {
          ctx.fillStyle = s.player.slashAnim > 0 ? '#72efdd' : '#e63946';
          ctx.strokeStyle = '#ffd166';
          BunnyArt.roundRect(ctx, 332, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText('⚔ SLASH (Space)', 402, 401);

          ctx.fillStyle = s.player.isBlocking ? '#48cae4' : '#2563eb';
          ctx.strokeStyle = s.player.isBlocking ? '#ffffff' : s.flags.shieldCursed ? '#ff6b9d' : '#ffd166';
          BunnyArt.roundRect(ctx, 488, 380, 140, 32, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.fillText(blockLabel, 558, 401);
        }
        ctx.restore();
      }

      if (s.mode === 'intro') {
        ctx.fillStyle = 'rgba(18, 12, 34, 0.8)';
        BunnyArt.roundRect(ctx, 16, 372, 280, 34, 8);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 13px Trebuchet MS';
        ctx.textAlign = 'left';
        ctx.fillText(
          this.isTouchDevice ? 'INTRO CINEMATIC  •  Tap to continue' : 'INTRO CINEMATIC  •  Right-Click to continue',
          26,
          394
        );

        ctx.fillStyle = '#3c2a63';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        BunnyArt.roundRect(ctx, 804, 372, 140, 34, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.fillText('SKIP INTRO >>', 874, 394);
      }

      if (s.mode === 'fainted') {
        ctx.fillStyle = 'rgba(16, 10, 32, 0.78)';
        ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
        ctx.fillStyle = '#2b2152';
        ctx.strokeStyle = '#ff6b9d';
        ctx.lineWidth = 3;
        BunnyArt.roundRect(ctx, 240, 110, 480, 225, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 28px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.fillText('BONK! Out of Hearts!', 480, 165);
        ctx.fillStyle = '#f1ebff';
        ctx.font = '14px Trebuchet MS';
        const faintTip = s.room === 'dungeon_3'
          ? 'Tip: Big Cave Monster smashes through Shields! DODGE and shoot Arrows (E)!'
          : s.flags.shieldCursed
            ? 'Tip: HOLD DOWN Right-Click, Shift, or 🛡 HOLD BLOCK to block cursed attacks!'
            : !s.inventory.includes('shield')
              ? 'Tip: Watch for coconuts & cave hazards — heal at Fridge or Rocky\'s Shop!'
              : 'Tip: Hold Right-Click, Shift, or click 🛡 BLOCK to block attacks with your Shield!';
        ctx.fillText(faintTip, 480, 206);
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = BunnyArt.INK;
        BunnyArt.roundRect(ctx, 350, 250, 260, 56, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1b1128';
        ctx.font = 'bold 19px Trebuchet MS';
        ctx.fillText('Wake Up (5 Hearts)', 480, 285);
      }

      if (s.mode === 'victory' && !s.activeSpeech && s.speechQueue.length === 0) {
        ctx.fillStyle = 'rgba(18, 12, 34, 0.74)';
        ctx.fillRect(0, 0, CANVAS_W, SCENE_H);
        ctx.fillStyle = '#281d4f';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4;
        BunnyArt.roundRect(ctx, 195, 62, 570, 314, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 31px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.fillText('BUNNYWORLD CHAMPION!', 480, 116);

        ctx.fillStyle = '#72efdd';
        ctx.font = 'bold 17px Trebuchet MS';
        ctx.fillText('All 4 Dungeons Conquered, Curse Broken & Evil Bunny Cured!', 480, 152);

        ctx.fillStyle = '#f2ecff';
        ctx.font = '15px Trebuchet MS';
        ctx.fillText('You conquered the Cave, Slide, Savannah, AND Secret Forest Dungeons —', 480, 192);
        ctx.fillText('beating the Apple Tree and all 5 waves of the Rolling Forest Boss!', 480, 216);
        ctx.fillText(`Hearts Remaining: ${s.hearts} / ${s.maxHearts}  •  Happy Bunnies: 2`, 480, 250);

        ctx.fillStyle = '#4ecdc4';
        ctx.strokeStyle = BunnyArt.INK;
        ctx.lineWidth = 2.5;
        BunnyArt.roundRect(ctx, 285, 295, 180, 48, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#141026';
        ctx.font = 'bold 16px Trebuchet MS';
        ctx.fillText('Keep Exploring', 375, 325);

        ctx.fillStyle = '#ffd166';
        BunnyArt.roundRect(ctx, 495, 295, 180, 48, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#141026';
        ctx.fillText('Play Again', 585, 325);
      }

      ctx.restore();
      this.renderScummUI(ctx);
    }

    renderTopHud(ctx) {
      const s = this.state;
      if (s.mode !== 'intro') {
        const shakeX = s.damageFlash > 0 ? Math.sin(this.time * 55) * 5 : 0;
        ctx.save();
        ctx.translate(shakeX, 0);
        ctx.fillStyle = 'rgba(22, 15, 42, 0.82)';
        ctx.strokeStyle = '#5c4b94';
        ctx.lineWidth = 2;
        BunnyArt.roundRect(ctx, 12, 10, 152, 38, 10);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < s.maxHearts; i++) {
          BunnyArt.drawHeart(ctx, 32 + i * 28, 31, 18, i < s.hearts);
        }
        ctx.restore();

        // Sprint Stamina Bar right below Hearts!
        const p = s.player;
        const pct = Math.max(0, Math.min(1, p.stamina / p.maxStamina));
        const exhausted = p.staminaExhausted;
        const activeSprint = p.isSprinting || p.sprintToggle;
        ctx.save();
        ctx.fillStyle = 'rgba(22, 15, 42, 0.84)';
        ctx.strokeStyle = exhausted
          ? (Math.sin(this.time * 12) > 0 ? '#fb7185' : '#f97316')
          : activeSprint
            ? '#38bdf8'
            : '#5c4b94';
        ctx.lineWidth = activeSprint || exhausted ? 2.4 : 2;
        BunnyArt.roundRect(ctx, 12, 54, 152, 28, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 10px Trebuchet MS';
        ctx.textAlign = 'left';
        ctx.fillStyle = exhausted ? '#fda4af' : activeSprint ? '#72efdd' : '#e2dcff';
        const stamText = exhausted
          ? 'RECHARGING...'
          : p.isSprinting
            ? 'SPRINTING!'
            : p.sprintToggle
              ? 'SPRINT ON (C)'
              : 'SPRINT (C)';
        ctx.fillText(stamText, 20, 66);

        ctx.textAlign = 'right';
        ctx.fillStyle = exhausted ? '#fb7185' : '#ffd166';
        ctx.fillText(`${Math.round(pct * 100)}%`, 156, 66);

        // Bar track
        ctx.fillStyle = '#120b24';
        BunnyArt.roundRect(ctx, 20, 70, 136, 7, 4);
        ctx.fill();

        // Bar fill
        if (pct > 0.01) {
          const grad = ctx.createLinearGradient(20, 70, 156, 70);
          if (exhausted) {
            grad.addColorStop(0, '#f43f5e');
            grad.addColorStop(1, '#fb923c');
          } else if (activeSprint) {
            grad.addColorStop(0, '#38bdf8');
            grad.addColorStop(1, '#ffd166');
          } else {
            grad.addColorStop(0, '#22c55e');
            grad.addColorStop(1, '#38bdf8');
          }
          ctx.fillStyle = grad;
          BunnyArt.roundRect(ctx, 20, 70, Math.max(6, 136 * pct), 7, 4);
          ctx.fill();
        }

        // Ready-threshold tick mark (30%) when recharging from exhaustion
        if (exhausted) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillRect(20 + 136 * 0.3 - 1, 69, 2, 9);
        }
        ctx.restore();

        // Day / Night Cycle Clock Pill right below Stamina Bar!
        if (BunnyArt.getDayNightInfo) {
          const dn = BunnyArt.getDayNightInfo(s.dayNightTime);
          const mins = Math.floor(dn.secondsUntilSwitch / 60);
          const secs = dn.secondsUntilSwitch % 60;
          const timerTxt = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
          ctx.save();
          ctx.fillStyle = dn.isNight ? 'rgba(14, 18, 46, 0.86)' : 'rgba(28, 22, 48, 0.84)';
          ctx.strokeStyle = dn.isNight ? '#818cf8' : dn.sunsetGlow > 0.2 ? '#fb923c' : '#fbbf24';
          ctx.lineWidth = 1.8;
          BunnyArt.roundRect(ctx, 12, 87, 152, 23, 7);
          ctx.fill();
          ctx.stroke();

          // Sun or Crescent Moon icon
          const ix = 26, iy = 98.5;
          if (dn.isNight) {
            ctx.fillStyle = '#e0e7ff';
            ctx.beginPath(); ctx.arc(ix, iy, 6.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#101536';
            ctx.beginPath(); ctx.arc(ix + 2.8, iy - 1.6, 5.4, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = dn.sunsetGlow > 0.25 ? '#fb923c' : '#fde047';
            ctx.beginPath(); ctx.arc(ix, iy, 5.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = dn.sunsetGlow > 0.25 ? '#fdba74' : '#fef08a';
            ctx.lineWidth = 1.3;
            for (let r = 0; r < 8; r++) {
              const a = (r * Math.PI) / 4 + this.time * 0.4;
              ctx.beginPath();
              ctx.moveTo(ix + Math.cos(a) * 6.5, iy + Math.sin(a) * 6.5);
              ctx.lineTo(ix + Math.cos(a) * 8.6, iy + Math.sin(a) * 8.6);
              ctx.stroke();
            }
          }

          ctx.font = 'bold 10.5px Trebuchet MS';
          ctx.textAlign = 'left';
          ctx.fillStyle = dn.isNight ? '#c7d2fe' : dn.sunsetGlow > 0.25 ? '#fed7aa' : '#fef08a';
          ctx.fillText(dn.phaseLabel.toUpperCase(), 39, 102);

          ctx.textAlign = 'right';
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 10px Trebuchet MS';
          ctx.fillText(timerTxt, 156, 102);
          ctx.restore();
        }
      }

      const room = BunnyWorldData.getRoomData(s.room, s);
      ctx.save();
      ctx.font = 'bold 13px Trebuchet MS';
      const titleW = ctx.measureText(room.title).width + 26;
      ctx.fillStyle = 'rgba(22, 15, 42, 0.82)';
      ctx.strokeStyle = '#5c4b94';
      ctx.lineWidth = 2;
      BunnyArt.roundRect(ctx, CANVAS_W - titleW - 12, 10, titleW, 30, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'center';
      ctx.fillText(room.title, CANVAS_W - titleW / 2 - 12, 30);

      // Dynamic Act Checklist Pill!
      let checks = null;
      if (s.flags.bunnyCloned && !s.flags.evilBunnySpawned) {
        const wb = s.workbench;
        checks = [
          { label: 'Glue', ok: s.inventory.includes('glue') || wb.glue || s.flags.potionCrafted },
          { label: 'Iron', ok: s.inventory.includes('iron') || wb.iron || s.flags.potionCrafted },
          { label: 'Coal', ok: s.inventory.includes('coal') || wb.coal || s.flags.potionCrafted },
          { label: 'Electronics', ok: s.inventory.includes('electronics') || wb.electronics || s.flags.potionCrafted }
        ];
      } else if (s.flags.evilBunnySpawned && !s.flags.swordCrafted) {
        const swb = s.swordBench;
        checks = [
          { label: 'Sharp Iron', ok: s.inventory.includes('sharp_iron') || swb.sharp_iron },
          { label: 'Wood', ok: s.inventory.includes('wood') || swb.wood },
          { label: 'Bat Goop', ok: s.inventory.includes('bat_goop') || swb.bat_goop },
          { label: 'Tape', ok: s.inventory.includes('tape') || swb.tape }
        ];
      } else if (s.flags.swordCrafted && !s.flags.gotShield) {
        checks = [
          { label: 'Mine Diamonds', ok: s.flags.gotDiamonds },
          { label: 'Buy Shield at Shop', ok: s.flags.gotShield }
        ];
      } else if (s.flags.gotShield && !s.flags.bossDefeated) {
        checks = [
          { label: 'Plants', ok: s.dungeonCleared.dungeon_1 },
          { label: 'Werewolves', ok: s.dungeonCleared.dungeon_2 },
          { label: 'Spiders (Bow)', ok: s.dungeonCleared.dungeon_spider && s.inventory.includes('bow') },
          { label: 'Cave Monster', ok: s.dungeonCleared.dungeon_3 }
        ];
      } else if (s.flags.slideDungeonOpen && !s.flags.slideBossDefeated) {
        checks = [
          { label: 'Zombies', ok: s.dungeonCleared.slide_1 },
          { label: 'Skeletons', ok: s.dungeonCleared.slide_2 },
          { label: 'Slimes & Chest', ok: s.dungeonCleared.slide_3 && s.flags.openedSlideChest },
          { label: 'Slide Boss', ok: s.dungeonCleared.slide_4 }
        ];
      } else if (s.flags.savannahOpen && !s.flags.savannahBossDefeated) {
        checks = [
          { label: 'Bed', ok: s.flags.savannahSecretOpen },
          { label: 'Hyenas', ok: s.dungeonCleared.savannah_1 },
          { label: 'Scorpions', ok: s.dungeonCleared.savannah_2 },
          { label: 'Foxes (Shield)', ok: s.dungeonCleared.savannah_fox && s.inventory.includes('reflect_shield') },
          { label: 'Savannah Boss', ok: s.dungeonCleared.savannah_3 }
        ];
      } else if (s.flags.forestOpen && !s.flags.forestBossDefeated) {
        checks = [
          { label: 'Chop Tree', ok: s.flags.forestSecretOpen },
          { label: 'Apple Tree (Boomerang)', ok: s.dungeonCleared.forest_1 && s.inventory.includes('boomerang') },
          { label: 'Forest Boss (5 Waves)', ok: s.dungeonCleared.forest_2 }
        ];
      } else if (s.flags.workbenchDungeonOpen && !s.flags.dragonBossDefeated) {
        checks = [
          { label: 'Bed Bugs (Water Gun)', ok: s.dungeonCleared.wb_1 && s.inventory.includes('water_gun') },
          { label: 'Flying Dragon Boss', ok: s.dungeonCleared.wb_2 }
        ];
      } else if (s.flags.finalLairOpen && !s.flags.evilBunnyDefeated) {
        checks = [
          { label: 'Below Savannah Bed: Evil Bunny Boss', ok: s.dungeonCleared.evil_bunny_lair }
        ];
      }

      if (checks) {
        ctx.font = 'bold 11px Trebuchet MS';
        let totalW = 16;
        const texts = checks.map((ch) => {
          const t = (ch.ok ? '✓ ' : '○ ') + ch.label;
          const w = ctx.measureText(t).width;
          totalW += w + 14;
          return { t, w, ok: ch.ok };
        });
        const bx = CANVAS_W - totalW - 12;
        const by = 46;
        ctx.fillStyle = 'rgba(22, 15, 42, 0.85)';
        ctx.strokeStyle = s.flags.evilBunnySpawned ? '#ff6b9d' : '#4ecdc4';
        ctx.lineWidth = 1.6;
        BunnyArt.roundRect(ctx, bx, by, totalW, 26, 7);
        ctx.fill();
        ctx.stroke();

        let cx = bx + 10;
        ctx.textAlign = 'left';
        for (const item of texts) {
          ctx.fillStyle = item.ok ? '#80ed99' : '#d5cdf0';
          ctx.fillText(item.t, cx, by + 17);
          cx += item.w + 14;
        }
      }
      ctx.restore();
    }

    renderSpeech(ctx, speech) {
      const s = this.state;
      let tx = s.player.x;
      let ty = s.player.y - 134;
      let color = '#fff5d6';

      if (speech.speaker === 'bunny') {
        tx = s.bunny.x;
        ty = s.bunny.y - 68;
        color = '#ffafcc';
      } else if (speech.speaker === 'clone') {
        tx = s.room === 'dungeon_3' && !s.flags.bossDefeated ? 480 : s.cloneBunny.x;
        ty = s.room === 'dungeon_3' && !s.flags.bossDefeated ? 105 : s.cloneBunny.y - 72;
        color = s.cloneBunny.isEvil ? '#ff6b9d' : '#72efdd';
      } else if (speech.speaker === 'bat') {
        tx = 350;
        ty = 175;
        color = '#ffd166';
      } else if (speech.speaker === 'shopkeeper') {
        tx = 480;
        ty = 148;
        color = '#80ed99';
      } else if (speech.speaker === 'elder') {
        tx = 342;
        ty = 198;
        color = '#fde68a';
      } else if (speech.speaker === 'giant_bunny') {
        tx = s.giantBunny.x;
        ty = s.giantBunny.y - 165;
        color = '#ff4d6d';
      }

      ctx.save();
      ctx.font = 'bold 16px Trebuchet MS';
      const maxWidth = 440;
      const words = speech.text.split(' ');
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width > maxWidth && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);

      const lineH = 21;
      const boxH = lines.length * lineH + 26;
      const clampedX = Math.max(230, Math.min(CANVAS_W - 230, tx));
      const clampedY = Math.max(58 + boxH, Math.min(SCENE_H - 42, ty));

      const promptText = this.isTouchDevice ? 'Tap bubble or NEXT ▸' : 'Right-Click to continue ▸';
      ctx.font = 'bold 11px Trebuchet MS';
      let widest = ctx.measureText(promptText).width;
      ctx.font = 'bold 16px Trebuchet MS';
      lines.forEach((l) => {
        widest = Math.max(widest, ctx.measureText(l).width);
      });
      this.speechBubbleRect = {
        x: clampedX - widest / 2 - 16,
        y: clampedY - boxH,
        w: widest + 32,
        h: boxH + 6
      };
      ctx.fillStyle = 'rgba(18, 12, 34, 0.84)';
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 1.6;
      BunnyArt.roundRect(ctx, this.speechBubbleRect.x, this.speechBubbleRect.y, this.speechBubbleRect.w, this.speechBubbleRect.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#120a21';
      ctx.fillStyle = color;
      lines.forEach((line, idx) => {
        const ly = clampedY - boxH + 22 + idx * lineH;
        ctx.strokeText(line, clampedX, ly);
        ctx.fillText(line, clampedX, ly);
      });

      const pulse = 0.65 + Math.abs(Math.sin(this.time * 4.5)) * 0.35;
      ctx.globalAlpha = pulse;
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(promptText, clampedX, clampedY - 2);
      ctx.restore();
    }

    buildSentenceLine() {
      const s = this.state;
      if (s.mode === 'intro') return 'Palm Tree Playground — Intro Cinematic';
      if (s.mode === 'clone_cutscene') return 'Oh no! Cloning Machine Mishap!';
      if (s.mode === 'evil_cutscene') return 'PLOT TWIST! The Potion Made the Bunny EVIL!';
      if (s.mode === 'giant_bunny_cutscene') return 'WHOA!! The Evil Bunny Turned GIANT & ANGRY!';
      if (s.mode === 'savannah_taunt_cutscene') return 'NEXT STOP: THE SAVANNAH!!';
      if (s.mode === 'forest_taunt_cutscene') return 'ONE LAST BOSS: TO THE FOREST!!';
      if (s.mode === 'sleep_cutscene') return 'Zzz... Sleeping in the Savannah Village Bed...';

      if (this.hoveredEnemy) {
        if (s.selectedItem === 'boomerang') {
          return `🪃 Throw Forest Boomerang at ${this.hoveredEnemy.name}!`;
        }
        if (s.selectedItem === 'dart') {
          return `🎯 Throw Slide Dart at ${this.hoveredEnemy.name}!`;
        }
        if (s.selectedItem === 'bow') {
          return `🏹 Shoot ${this.hoveredEnemy.name} with Bow & Arrows!`;
        }
        return `⚔ Slash ${this.hoveredEnemy.name} with Iron Sword!`;
      }

      const verb = s.activeVerb;
      const selItem = s.selectedItem ? BunnyWorldData.ITEMS[s.selectedItem].name : null;
      const hoverName = this.hoveredHotspot
        ? this.hoveredHotspot.name
        : this.hoveredInv
          ? BunnyWorldData.ITEMS[this.hoveredInv].name
          : '';

      if (selItem) {
        const prep = verb === 'Give' ? 'to' : 'with';
        return `${verb} ${selItem} ${prep} ${hoverName}`;
      }
      return hoverName ? `${verb} ${hoverName}` : verb;
    }

    renderScummUI(ctx) {
      const s = this.state;

      ctx.fillStyle = '#161029';
      ctx.fillRect(0, SCENE_H, CANVAS_W, SENTENCE_H);
      ctx.strokeStyle = '#4a3b7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, SCENE_H);
      ctx.lineTo(CANVAS_W, SCENE_H);
      ctx.moveTo(0, UI_Y);
      ctx.lineTo(CANVAS_W, UI_Y);
      ctx.stroke();

      ctx.fillStyle = this.hoveredEnemy ? '#ff6b9d' : '#ffd166';
      ctx.font = 'bold 17px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText(this.buildSentenceLine(), CANVAS_W / 2, SCENE_H + 22);

      ctx.fillStyle = '#20183a';
      ctx.fillRect(0, UI_Y, CANVAS_W, CANVAS_H - UI_Y);

      ctx.strokeStyle = '#4a3b7a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(345, UI_Y + 6);
      ctx.lineTo(345, CANVAS_H - 8);
      ctx.stroke();

      for (const vr of VERB_RECTS) {
        const isActive = s.activeVerb === vr.verb && s.mode === 'play';
        const isHover = this.hoveredVerb === vr.verb && s.mode === 'play';

        ctx.fillStyle = isActive ? '#9b5de5' : isHover ? '#3b2d6b' : '#2b204d';
        ctx.strokeStyle = isActive ? '#ffd166' : isHover ? '#72efdd' : '#514085';
        ctx.lineWidth = isActive ? 2.5 : 1.8;
        BunnyArt.roundRect(ctx, vr.x, vr.y, vr.w, vr.h, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isActive ? '#ffffff' : isHover ? '#ffd166' : '#dcd4f5';
        ctx.font = 'bold 15px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.fillText(vr.verb, vr.x + vr.w / 2, vr.y + 24);
      }

      for (const ir of INV_RECTS) {
        const itemId = s.inventory[ir.slot];
        const isSelected = itemId && s.selectedItem === itemId;
        const isHover = itemId && this.hoveredInv === itemId;

        ctx.fillStyle = isSelected ? '#413075' : isHover ? '#33265c' : '#191230';
        ctx.strokeStyle = isSelected ? '#ffd166' : isHover ? '#72efdd' : '#3d2f6b';
        ctx.lineWidth = isSelected ? 2.5 : 1.8;
        BunnyArt.roundRect(ctx, ir.x, ir.y, ir.w, ir.h, 8);
        ctx.fill();
        ctx.stroke();

        if (itemId) {
          const item = BunnyWorldData.ITEMS[itemId];
          BunnyArt.drawItemIcon(ctx, itemId, ir.x + 28, ir.y + 30, 34);
          ctx.fillStyle = isSelected ? '#ffd166' : '#f4efff';
          ctx.font = 'bold 12px Trebuchet MS';
          ctx.textAlign = 'left';
          const words = item.name.split(' ');
          if (words.length >= 2 && item.name.length > 12) {
            const half = Math.ceil(words.length / 2);
            ctx.fillText(words.slice(0, half).join(' '), ir.x + 52, ir.y + 26);
            ctx.fillText(words.slice(half).join(' '), ir.x + 52, ir.y + 42);
          } else {
            ctx.fillText(item.name, ir.x + 52, ir.y + 34);
          }
        }
      }
    }

    // ==================== CHEAT CODES & BOSS WARPS ====================
    applyCheatCode(rawCode) {
      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const aliases = {
        SAVANNAHBOSS: 'LIONBOSS',
        KILLERBUNNY: 'BUNNYBOSS',
        EVILBUNNY: 'BUNNYBOSS',
        GODHEAL: 'HEAL'
      };
      const key = aliases[code] || code;

      if (key === 'HEAL') {
        if (!this.started) {
          this.started = true;
          const startOverlay = document.getElementById('start-overlay');
          if (startOverlay) startOverlay.classList.add('hidden');
          BunnyAudio.init();
          BunnyAudio.startMusic();
          this.resetState(false);
        }
        this.state.hearts = this.state.maxHearts;
        this.state.player.stamina = this.state.player.maxStamina;
        this.state.player.staminaExhausted = false;
        this.state.player.staminaRegenDelay = 0;
        if (this.state.mode === 'fainted') this.state.mode = 'play';
        BunnyAudio.play('heal');
        this.spawnParticles(this.state.player.x, this.state.player.y - 72, 'heart', 12);
        return { ok: true, message: 'Full 5/5 Hearts restored!' };
      }

      if (key === 'NIGHT' || key === 'DAY' || key === 'AFTERNOON' || key === 'SUNSET') {
        if (!this.started) {
          this.started = true;
          const startOverlay = document.getElementById('start-overlay');
          if (startOverlay) startOverlay.classList.add('hidden');
          BunnyAudio.init();
          BunnyAudio.startMusic();
          this.resetState(false);
        }
        this.state.dayNightTime = key === 'NIGHT' ? 360 : key === 'SUNSET' ? 290 : key === 'AFTERNOON' ? 240 : 120;
        BunnyAudio.play('magic');
        return {
          ok: true,
          message: key === 'NIGHT'
            ? 'Starry Night has fallen!'
            : key === 'SUNSET'
              ? 'Golden Sunset glowing!'
              : key === 'AFTERNOON'
                ? 'Afternoon set (1 minute until Night)!'
                : 'Bright Sunny Day restored!'
        };
      }

      const presets = {
        CAVEBOSS: {
          label: 'Big Cave Monster (Cave Dungeon)',
          room: 'dungeon_3', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'gotDiamonds', 'gotTape', 'gotWood', 'gotBatGoop', 'gotSharpIron'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider']
        },
        SLIDEBOSS: {
          label: 'Slide Boss (Slide Dungeon)',
          room: 'slide_4', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow', 'dart'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3']
        },
        LIONBOSS: {
          label: 'Golden Savannah Lion Boss (Savannah Dungeon)',
          room: 'savannah_3', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox']
        },
        APPLETREE: {
          label: 'Apple-Launching Tree (Forest Dungeon 1)',
          room: 'forest_1', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen', 'savannahBossDefeated', 'forestOpen', 'forestSecretOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox', 'savannah_3']
        },
        FORESTBOSS: {
          label: 'Rolling Poison Forest Boss (Forest Dungeon 2)',
          room: 'forest_2', x: 845, y: 392,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield', 'boomerang'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen', 'savannahBossDefeated', 'forestOpen', 'forestSecretOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox', 'savannah_3', 'forest_1']
        },
        BEDBUGS: {
          label: 'Short Bed Bugs (Workbench Dungeon 1)',
          room: 'wb_1', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield', 'boomerang'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen', 'savannahBossDefeated', 'forestOpen', 'forestSecretOpen', 'forestBossDefeated', 'workbenchDungeonOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox', 'savannah_3', 'forest_1', 'forest_2']
        },
        DRAGONBOSS: {
          label: 'Flying Dragon Boss (Workbench Dungeon 2)',
          room: 'wb_2', x: 820, y: 350,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield', 'boomerang', 'water_gun'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen', 'savannahBossDefeated', 'forestOpen', 'forestSecretOpen', 'forestBossDefeated', 'workbenchDungeonOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox', 'savannah_3', 'forest_1', 'forest_2', 'wb_1']
        },
        BUNNYBOSS: {
          label: 'Killer Bunny Final Boss (3-Platform Lair)',
          room: 'evil_bunny_lair', x: 480, y: 348,
          inventory: ['sword', 'shield', 'bow', 'dart', 'reflect_shield', 'boomerang', 'water_gun'],
          flags: ['eggCracked', 'bunnyCloned', 'evilBunnySpawned', 'swordCrafted', 'gotShield', 'bossDefeated', 'shieldCursed', 'slideDungeonOpen', 'openedSlideChest', 'slideBossDefeated', 'savannahOpen', 'savannahSecretOpen', 'savannahBossDefeated', 'forestOpen', 'forestSecretOpen', 'forestBossDefeated', 'workbenchDungeonOpen', 'dragonBossDefeated', 'finalLairOpen'],
          cleared: ['dungeon_1', 'dungeon_2', 'dungeon_spider', 'dungeon_3', 'slide_1', 'slide_2', 'slide_3', 'slide_4', 'savannah_1', 'savannah_2', 'savannah_fox', 'savannah_3', 'forest_1', 'forest_2', 'wb_1', 'wb_2']
        }
      };

      const preset = presets[key];
      if (!preset) {
        return { ok: false, message: `Unknown code "${rawCode}". Try CAVEBOSS, SLIDEBOSS, LIONBOSS, FORESTBOSS, DRAGONBOSS, BUNNYBOSS, or HEAL!` };
      }

      this.started = true;
      const startOverlay = document.getElementById('start-overlay');
      if (startOverlay) startOverlay.classList.add('hidden');
      BunnyAudio.init();
      BunnyAudio.startMusic();

      this.resetState(false);
      const s = this.state;
      s.mode = 'play';
      s.hearts = s.maxHearts;
      s.bunny.visible = true;
      for (const fl of preset.flags) s.flags[fl] = true;
      for (const rm of preset.cleared) s.dungeonCleared[rm] = true;
      s.inventory = [...preset.inventory];
      s.speechQueue = [];
      s.activeSpeech = null;
      this.enterRoom(preset.room, preset.x, preset.y);
      BunnyAudio.play('secret');
      return { ok: true, message: `Warped to ${preset.label}!` };
    }

    fireTouchRanged() {
      const s = this.state;
      if (!this.started || !BunnyWorldData.isDungeonRoom(s.room) || s.mode !== 'play') return;
      if (s.room === 'wb_2' && s.inventory.includes('water_gun')) {
        this.shootWaterGun();
      } else if (s.inventory.includes('water_gun') && BunnyWorldData.isWorkbenchDungeonRoom(s.room)) {
        this.shootWaterGun();
      } else if (s.inventory.includes('boomerang') && (BunnyWorldData.isForestDungeonRoom(s.room) || (!s.inventory.includes('dart') && !s.inventory.includes('bow')))) {
        this.throwBoomerang();
      } else if (s.inventory.includes('dart') && (BunnyWorldData.isSlideDungeonRoom(s.room) || !s.inventory.includes('bow'))) {
        this.throwDart();
      } else if (s.inventory.includes('bow')) {
        this.shootArrow();
      } else if (s.inventory.includes('water_gun')) {
        this.shootWaterGun();
      } else if (s.inventory.includes('boomerang')) {
        this.throwBoomerang();
      } else if (s.inventory.includes('dart')) {
        this.throwDart();
      }
    }

    syncTouchPadUI() {
      const ui = this._touchUI;
      if (!ui) return;
      const s = this.state;
      const hasSpeech = Boolean(s.activeSpeech);
      if (ui.lastSpeech !== hasSpeech) {
        ui.lastSpeech = hasSpeech;
        ui.btnNext.classList.toggle('speech-ready', hasSpeech);
      }

      const hasWater = s.inventory.includes('water_gun');
      const hasBoom = s.inventory.includes('boomerang');
      const hasDart = s.inventory.includes('dart');
      const hasBow = s.inventory.includes('bow');
      const dragonBoth = s.room === 'wb_2' && hasWater && hasDart;

      let rangedLabel = 'BOW';
      let rangedAvail = hasWater || hasBoom || hasDart || hasBow;
      if (dragonBoth || (hasWater && BunnyWorldData.isWorkbenchDungeonRoom(s.room))) {
        rangedLabel = 'WATER';
      } else if (hasBoom && (BunnyWorldData.isForestDungeonRoom(s.room) || (!hasDart && !hasBow))) {
        rangedLabel = 'BOOMERANG';
      } else if (hasDart && (BunnyWorldData.isSlideDungeonRoom(s.room) || !hasBow)) {
        rangedLabel = 'DART';
      } else if (hasBow) {
        rangedLabel = 'BOW';
      } else if (hasWater) {
        rangedLabel = 'WATER';
      }

      if (ui.lastRangedLabel !== rangedLabel) {
        ui.lastRangedLabel = rangedLabel;
        ui.btnRanged.textContent = rangedLabel;
      }
      if (ui.lastRangedAvail !== rangedAvail) {
        ui.lastRangedAvail = rangedAvail;
        ui.btnRanged.style.opacity = rangedAvail ? '1' : '0.45';
      }
      if (ui.lastDragonBoth !== dragonBoth) {
        ui.lastDragonBoth = dragonBoth;
        ui.btnDart2.classList.toggle('hidden', !dragonBoth);
      }

      const blockLabel = s.inventory.includes('reflect_shield')
        ? 'REFLECT'
        : s.flags.shieldCursed
          ? 'HOLD BLOCK'
          : 'BLOCK';
      if (ui.lastBlockLabel !== blockLabel) {
        ui.lastBlockLabel = blockLabel;
        ui.btnBlock.textContent = blockLabel;
      }

      const sprintLabel = s.player.staminaExhausted ? 'TIRED' : 'SPRINT';
      if (ui.lastSprintLabel !== sprintLabel) {
        ui.lastSprintLabel = sprintLabel;
        ui.btnSprint.textContent = sprintLabel;
      }
    }

    loop(ts) {
      requestAnimationFrame((t) => this.loop(t));
      const dt = Math.max(0, Math.min(0.05, (ts - (this.lastTs || ts)) / 1000));
      this.lastTs = ts;
      try {
        this.update(dt);
        this.render();
        this.syncTouchPadUI();
      } catch (err) {
        console.error('BunnyWorld loop error:', err);
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const engine = new BunnyGameEngine(canvas);
    window.BunnyEngine = engine;

    const overlay = document.getElementById('start-overlay');
    const cheatOverlay = document.getElementById('cheat-overlay');
    const cheatInput = document.getElementById('cheat-input');
    const cheatStatus = document.getElementById('cheat-status');
    const btnStart = document.getElementById('btn-start-game');
    const btnStartFullscreen = document.getElementById('btn-start-fullscreen');
    const btnHint = document.getElementById('btn-hint');
    const btnCheats = document.getElementById('btn-cheats');
    const btnTouchpad = document.getElementById('btn-touchpad');
    const btnFullscreen = document.getElementById('btn-fullscreen');
    const btnMobileFullscreen = document.getElementById('btn-mobile-fullscreen');
    const btnExitFullscreen = document.getElementById('btn-exit-fullscreen');
    const rotateHint = document.getElementById('rotate-hint');
    const btnCheatClose = document.getElementById('btn-cheat-close');
    const btnCheatApply = document.getElementById('btn-cheat-apply');
    const btnMusic = document.getElementById('btn-music');
    const btnSfx = document.getElementById('btn-sfx');
    const btnReplay = document.getElementById('btn-replay-intro');
    const btnRestart = document.getElementById('btn-restart');

    // ==================== MOBILE TOUCH GAMEPAD WIRING ====================
    const touchControls = document.getElementById('touch-controls');
    const joyZone = document.getElementById('touch-joy-zone');
    const joyKnob = document.getElementById('touch-joy-knob');
    const btnTouchNext = document.getElementById('touch-next');
    const btnTouchSprint = document.getElementById('touch-sprint');
    const btnTouchSlash = document.getElementById('touch-slash');
    const btnTouchRanged = document.getElementById('touch-ranged');
    const btnTouchDart2 = document.getElementById('touch-dart2');
    const btnTouchBlock = document.getElementById('touch-block');

    const setTouchPadVisible = (visible) => {
      if (!touchControls) return;
      touchControls.classList.toggle('hidden', !visible);
      if (btnTouchpad) {
        btnTouchpad.classList.toggle('active', visible);
        btnTouchpad.textContent = visible ? 'Touch Pad: On' : 'Touch Pad';
      }
    };

    const autoShowTouch = engine.isTouchDevice || window.innerWidth <= 820 || (window.innerHeight <= 540 && window.innerWidth <= 960);
    setTouchPadVisible(autoShowTouch);

    if (btnTouchpad) {
      btnTouchpad.addEventListener('click', () => {
        BunnyAudio.play('click');
        const currentlyVisible = touchControls && !touchControls.classList.contains('hidden');
        setTouchPadVisible(!currentlyVisible);
        btnTouchpad.blur();
        canvas.focus();
      });
    }

    // ==================== FULL SCREEN MODE (NATIVE API + AUTO-LANDSCAPE + MOBILE FALLBACK) ====================
    let isFullscreenMode = false;
    let rotateHintTimer = null;
    const hideRotateHint = () => {
      if (rotateHintTimer) {
        clearTimeout(rotateHintTimer);
        rotateHintTimer = null;
      }
      if (rotateHint) rotateHint.classList.add('hidden');
    };
    const maybeShowRotateHint = () => {
      if (!rotateHint || !isFullscreenMode) return;
      if (window.innerHeight > window.innerWidth && window.innerWidth <= 860) {
        rotateHint.classList.remove('hidden');
        if (rotateHintTimer) clearTimeout(rotateHintTimer);
        rotateHintTimer = setTimeout(() => {
          if (rotateHint) rotateHint.classList.add('hidden');
          rotateHintTimer = null;
        }, 3600);
      } else {
        hideRotateHint();
      }
    };

    const syncFullscreenUI = (active) => {
      isFullscreenMode = Boolean(active);
      document.body.classList.toggle('is-fullscreen', isFullscreenMode);
      if (btnFullscreen) {
        btnFullscreen.classList.toggle('active', isFullscreenMode);
        btnFullscreen.innerHTML = isFullscreenMode ? '&#x2715; Exit Full' : '&#x26F6; Full Screen';
      }
      if (btnExitFullscreen) {
        btnExitFullscreen.classList.toggle('hidden', !isFullscreenMode);
      }
      if (!isFullscreenMode) hideRotateHint();
    };

    const tryLockLandscape = () => {
      try {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          const p = screen.orientation.lock('landscape');
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (err) {}
    };

    const enterFullscreenMode = () => {
      // Request native Fullscreen synchronously inside the tap/click gesture first!
      const targets = [document.documentElement, document.getElementById('game-shell'), document.body].filter(Boolean);
      for (const el of targets) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
        if (!req) continue;
        try {
          const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : req.call(el);
          if (p && typeof p.then === 'function') {
            p.then(() => {
              tryLockLandscape();
              setTimeout(maybeShowRotateHint, 350);
            }).catch(() => {
              // Retry without options object for older mobile browsers
              try {
                const p2 = req.call(el);
                if (p2 && typeof p2.then === 'function') {
                  p2.then(() => {
                    tryLockLandscape();
                    setTimeout(maybeShowRotateHint, 350);
                  }).catch(() => {});
                }
              } catch (e2) {}
            });
          } else {
            tryLockLandscape();
          }
          break;
        } catch (err) {
          try {
            req.call(el);
            tryLockLandscape();
            break;
          } catch (e2) {}
        }
      }
      syncFullscreenUI(true);
      try { window.scrollTo(0, 1); } catch (err) {}
      setTimeout(maybeShowRotateHint, 450);
    };

    const exitFullscreenMode = () => {
      syncFullscreenUI(false);
      try {
        if (screen.orientation && typeof screen.orientation.unlock === 'function') {
          screen.orientation.unlock();
        }
      } catch (err) {}
      const nativeFs = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
      if (nativeFs) {
        const exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
        if (exitFn) {
          try {
            const p = exitFn.call(document);
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch (err) {}
        }
      }
    };

    const handleFullscreenToggle = (btnEl) => {
      if (isFullscreenMode) exitFullscreenMode();
      else enterFullscreenMode();
      BunnyAudio.play('click');
      if (btnEl) btnEl.blur();
      if (!engine.isTouchDevice) canvas.focus();
    };

    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', () => handleFullscreenToggle(btnFullscreen));
    }

    if (btnMobileFullscreen) {
      btnMobileFullscreen.addEventListener('click', () => {
        engine.isTouchDevice = true;
        enterFullscreenMode();
        BunnyAudio.play('click');
        btnMobileFullscreen.blur();
      });
    }

    if (btnExitFullscreen) {
      btnExitFullscreen.addEventListener('click', () => {
        exitFullscreenMode();
        BunnyAudio.play('click');
        btnExitFullscreen.blur();
        if (!engine.isTouchDevice) canvas.focus();
      });
    }

    window.addEventListener('resize', () => {
      if (isFullscreenMode && window.innerWidth >= window.innerHeight) {
        hideRotateHint();
      }
    });

    const onNativeFullscreenChange = () => {
      const nativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
      if (!nativeFs && isFullscreenMode) {
        syncFullscreenUI(false);
      } else if (nativeFs && !isFullscreenMode) {
        syncFullscreenUI(true);
      }
    };
    document.addEventListener('fullscreenchange', onNativeFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onNativeFullscreenChange);

    // Block Android Chrome / iOS Safari long-press context ("alt") menu, text selection & drag on touch gamepad!
    const blockLongPressMenu = (el, blockTouchStart) => {
      if (!el) return;
      el.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        return false;
      }, { capture: true });
      el.addEventListener('selectstart', (ev) => {
        ev.preventDefault();
      });
      el.addEventListener('dragstart', (ev) => {
        ev.preventDefault();
      });
      if (blockTouchStart) {
        el.addEventListener('touchstart', (ev) => {
          ev.preventDefault();
        }, { passive: false });
      }
    };
    if (touchControls) {
      blockLongPressMenu(touchControls, false);
      blockLongPressMenu(joyZone, true);
      [btnTouchNext, btnTouchSprint, btnTouchSlash, btnTouchRanged, btnTouchDart2, btnTouchBlock].forEach((b) => {
        blockLongPressMenu(b, true);
      });
    }
    // Global safeguard: never open browser context menu when long-pressing any touch control
    document.addEventListener('contextmenu', (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest('#touch-controls')) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }, { capture: true });

    if (btnTouchNext && btnTouchSprint && btnTouchSlash && btnTouchRanged && btnTouchDart2 && btnTouchBlock) {
      engine._touchUI = {
        btnNext: btnTouchNext,
        btnSprint: btnTouchSprint,
        btnRanged: btnTouchRanged,
        btnDart2: btnTouchDart2,
        btnBlock: btnTouchBlock,
        lastSpeech: null,
        lastRangedLabel: null,
        lastRangedAvail: null,
        lastDragonBoth: null,
        lastBlockLabel: null,
        lastSprintLabel: null
      };

      // Virtual Thumbstick (multi-touch safe via pointerId capture)
      if (joyZone && joyKnob) {
        let joyPtrId = null;
        const maxRadius = 36;
        const updateJoy = (clientX, clientY) => {
          const rect = joyZone.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          let dx = clientX - cx;
          let dy = clientY - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > maxRadius) {
            dx = (dx / dist) * maxRadius;
            dy = (dy / dist) * maxRadius;
          }
          joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
          engine.touchMove = { x: dx / maxRadius, y: dy / maxRadius };
        };
        const resetJoy = () => {
          joyPtrId = null;
          joyZone.classList.remove('active');
          joyKnob.style.transform = 'translate(0px, 0px)';
          engine.touchMove = { x: 0, y: 0 };
        };
        joyZone.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          engine.isTouchDevice = true;
          BunnyAudio.init();
          joyPtrId = ev.pointerId;
          try { if (joyZone.setPointerCapture) joyZone.setPointerCapture(ev.pointerId); } catch {}
          joyZone.classList.add('active');
          updateJoy(ev.clientX, ev.clientY);
        });
        joyZone.addEventListener('pointermove', (ev) => {
          if (ev.pointerId !== joyPtrId) return;
          ev.preventDefault();
          updateJoy(ev.clientX, ev.clientY);
        });
        joyZone.addEventListener('pointerup', (ev) => {
          if (ev.pointerId !== joyPtrId) return;
          resetJoy();
        });
        joyZone.addEventListener('pointercancel', (ev) => {
          if (ev.pointerId !== joyPtrId) return;
          resetJoy();
        });
      }

      // Tap button: NEXT word bubble (or wake up when fainted)
      btnTouchNext.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        engine.isTouchDevice = true;
        BunnyAudio.init();
        if (!engine.started) return;
        if (engine.state.activeSpeech) {
          BunnyAudio.play('click');
          engine.advanceSpeech();
        } else if (engine.state.mode === 'fainted') {
          engine.handleClick(480, 280, false);
        }
      });

      // Hold button: SPRINT
      const bindHoldBtn = (btn, onChange) => {
        let activePtr = null;
        const release = (ev) => {
          if (activePtr !== null && ev && ev.pointerId !== activePtr) return;
          activePtr = null;
          btn.classList.remove('pressed');
          onChange(false);
        };
        btn.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          engine.isTouchDevice = true;
          BunnyAudio.init();
          activePtr = ev.pointerId;
          try { if (btn.setPointerCapture) btn.setPointerCapture(ev.pointerId); } catch {}
          btn.classList.add('pressed');
          onChange(true);
        });
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('lostpointercapture', release);
      };

      bindHoldBtn(btnTouchSprint, (held) => {
        engine.touchSprintHeld = held;
      });
      bindHoldBtn(btnTouchBlock, (held) => {
        engine.touchBlockHeld = held;
      });

      // Tap buttons: SLASH, RANGED, DART2 (Dragon Lair)
      btnTouchSlash.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        engine.isTouchDevice = true;
        BunnyAudio.init();
        if (engine.started && BunnyWorldData.isDungeonRoom(engine.state.room) && engine.state.mode === 'play') {
          engine.performSwordSlash();
        }
      });
      btnTouchRanged.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        engine.isTouchDevice = true;
        BunnyAudio.init();
        engine.fireTouchRanged();
      });
      btnTouchDart2.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        engine.isTouchDevice = true;
        BunnyAudio.init();
        if (engine.started && BunnyWorldData.isDungeonRoom(engine.state.room) && engine.state.mode === 'play') {
          engine.throwDart();
        }
      });
    }

    const closeCheats = () => {
      if (cheatOverlay) {
        cheatOverlay.classList.add('hidden');
        cheatOverlay.setAttribute('aria-hidden', 'true');
      }
      canvas.focus();
    };

    const runCheatFromUI = (code) => {
      const res = engine.applyCheatCode(code);
      if (cheatStatus) {
        cheatStatus.textContent = res.message;
        cheatStatus.classList.toggle('err', !res.ok);
      }
      if (res.ok) {
        if (cheatInput) cheatInput.value = '';
        closeCheats();
      }
    };

    if (btnCheats && cheatOverlay) {
      btnCheats.addEventListener('click', () => {
        BunnyAudio.play('click');
        cheatOverlay.classList.remove('hidden');
        cheatOverlay.setAttribute('aria-hidden', 'false');
        if (cheatStatus) {
          cheatStatus.textContent = '';
          cheatStatus.classList.remove('err');
        }
        if (cheatInput) {
          cheatInput.value = '';
          cheatInput.focus();
        }
      });
    }
    if (btnCheatClose) btnCheatClose.addEventListener('click', closeCheats);
    if (btnCheatApply && cheatInput) {
      btnCheatApply.addEventListener('click', () => runCheatFromUI(cheatInput.value));
      cheatInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          runCheatFromUI(cheatInput.value);
        }
      });
    }
    document.querySelectorAll('.cheat-warp-btn').forEach((btn) => {
      btn.addEventListener('click', () => runCheatFromUI(btn.getAttribute('data-code')));
    });

    const refocusCanvas = (btn) => {
      if (btn) btn.blur();
      canvas.focus();
    };

    btnStart.addEventListener('click', () => {
      overlay.classList.add('hidden');
      refocusCanvas(btnStart);
      engine.startGame();
    });

    if (btnStartFullscreen) {
      btnStartFullscreen.addEventListener('click', () => {
        overlay.classList.add('hidden');
        enterFullscreenMode();
        btnStartFullscreen.blur();
        engine.startGame();
      });
    }

    btnHint.addEventListener('click', () => {
      refocusCanvas(btnHint);
      if (!engine.started) return;
      BunnyAudio.play('click');
      engine.state.speechQueue = [];
      engine.state.activeSpeech = null;
      engine.queueSpeech('player', 'HINT: ' + BunnyWorldData.getHint(engine.state));
    });

    btnMusic.addEventListener('click', () => {
      refocusCanvas(btnMusic);
      const on = BunnyAudio.toggleMusic();
      btnMusic.textContent = on ? 'Music: On' : 'Music: Off';
    });

    btnSfx.addEventListener('click', () => {
      refocusCanvas(btnSfx);
      const on = BunnyAudio.toggleSfx();
      btnSfx.textContent = on ? 'SFX: On' : 'SFX: Off';
    });

    btnReplay.addEventListener('click', () => {
      overlay.classList.add('hidden');
      refocusCanvas(btnReplay);
      engine.replayIntro();
    });

    btnRestart.addEventListener('click', () => {
      overlay.classList.add('hidden');
      refocusCanvas(btnRestart);
      engine.started = true;
      BunnyAudio.init();
      BunnyAudio.startMusic();
      engine.resetState(true);
      engine.beginIntroCinematic();
    });
  });
})();
