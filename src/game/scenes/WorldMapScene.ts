import Phaser from 'phaser';
import playerSpritesheetUrl from '../../../assets/Sprout Lands - Sprites - Basic pack/Characters/Basic Charakter Spritesheet.png?url';
import worldMapUrl from '../../../assets/maps/worldmap.tmj?url';
import grassTilesUrl from '../../../assets/Sprout Lands - Sprites - Basic pack/Tilesets/Grass.png?url';

// Sprout Lands character sheet layout can vary by pack.
// If the character looks scrambled, adjust these two numbers to match the grid.
const PLAYER_FRAME_WIDTH = 48;
const PLAYER_FRAME_HEIGHT = 48;

const DEBUG_SHOW_TILESET_IMAGE = false;

const WORLD_SCALE = 4;

export class WorldMapScene extends Phaser.Scene {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  private player!: Phaser.Physics.Arcade.Sprite;
  private groundLayer!: Phaser.Tilemaps.TilemapLayer;
  private tilemap!: Phaser.Tilemaps.Tilemap;

  private loadingText?: Phaser.GameObjects.Text;

  private debugScreenOverlay?: Phaser.GameObjects.Container;
  private debugWorldGraphics?: Phaser.GameObjects.Graphics;
  private debugCamText?: Phaser.GameObjects.Text;

  private lastFacing: 'down' | 'up' | 'left' | 'right' = 'down';

  constructor() {
    super('WorldMapScene');
  }

  preload() {
    // Load the Tiled JSON world map.
    this.load.tilemapTiledJSON('worldMap', worldMapUrl);

    // Player spritesheet (Sprout Lands)
    this.load.spritesheet('player', playerSpritesheetUrl, {
      frameWidth: PLAYER_FRAME_WIDTH,
      frameHeight: PLAYER_FRAME_HEIGHT,
    });

    // Tileset texture used by the Tiled map.
    this.load.image('grassTiles', grassTilesUrl);

    // Tiny loading text
    const { width, height } = this.scale;
    this.loadingText = this.add
      .text(width / 2, height / 2, 'Loading…', {
        fontFamily: 'system-ui, Segoe UI, Roboto, Arial, sans-serif',
        fontSize: '14px',
        color: '#e6e6e6',
      })
      .setOrigin(0.5);
  }

  create() {
    this.loadingText?.destroy();
    this.loadingText = undefined;

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as any;

    this.tilemap = this.make.tilemap({ key: 'worldMap' });
    const tileset = this.tilemap.addTilesetImage('Grass', 'grassTiles', 16, 16, 0, 0);
    if (!tileset) throw new Error('Failed to add tileset image. Check tileset name/key.');

    const createdLayer = this.tilemap.createLayer('Ground', tileset, 0, 0);
    if (!createdLayer) throw new Error('Failed to create Ground layer from tilemap.');
    this.groundLayer = createdLayer;
    this.groundLayer.setDepth(0);
    this.groundLayer.setScale(WORLD_SCALE);

    if (DEBUG_SHOW_TILESET_IMAGE) {
      // Show the raw tileset texture in the top-left so we can verify it loaded correctly.
      this.add.image(12, 120, 'grassTiles').setOrigin(0, 0).setScrollFactor(0).setDepth(100_001);
    }

    this.createPlayerAnimations();

    // Camera
    this.cameras.main.setBackgroundColor('#0b1020');

    // World/camera bounds based on the rendered layer bounds.
    const bounds = this.groundLayer.getBounds();

    // If the map bounds are smaller than the viewport, Phaser will clamp the camera to an edge.
    // Expand bounds to at least the viewport size so the map can be centered.
    const viewW = this.scale.width;
    const viewH = this.scale.height;
    const worldW = Math.max(bounds.width, viewW);
    const worldH = Math.max(bounds.height, viewH);
    const worldX = bounds.centerX - worldW / 2;
    const worldY = bounds.centerY - worldH / 2;

    this.physics.world.setBounds(worldX, worldY, worldW, worldH);
    this.cameras.main.setBounds(worldX, worldY, worldW, worldH);

    // Zoom out slightly if needed to fit the whole map.
    const fitZoom = Math.min(1, (viewW / bounds.width) * 0.92, (viewH / bounds.height) * 0.92);
    this.cameras.main.setZoom(fitZoom);

    // Start player at the visual center of the map.
    const center = { x: bounds.centerX, y: bounds.centerY };
    this.player = this.physics.add
      .sprite(center.x, center.y - 10, 'player', 0)
      .setOrigin(0.5, 0.85)
      .setScale(4);

    // Player stays fixed; the world moves around them.
    this.player.setImmovable(true);
    this.player.setVelocity(0, 0);

    this.player.play('walk-down');

    // Arcade settings
    this.physics.world.setFPS(60);

    // Center camera on the map once. We do NOT follow the player.
    this.cameras.main.centerOn(bounds.centerX, bounds.centerY);

    // Lock player to the center of the screen.
    const camCenter = this.cameras.main.getWorldPoint(this.scale.width / 2, this.scale.height / 2);
    this.player.setPosition(camCenter.x, camCenter.y - 10);

    // Debug markers (dev aid)
    this.createDebugMarkers();
    this.scale.on('resize', () => this.createDebugMarkers());

    // Quick map sanity readout (does the layer contain tiles?)
    let nonEmpty = 0;
    for (let ty = 0; ty < this.tilemap.height; ty++) {
      for (let tx = 0; tx < this.tilemap.width; tx++) {
        const tile = this.groundLayer.layer.data[ty]?.[tx];
        if (tile && tile.index !== -1) nonEmpty++;
      }
    }
    this.add
      .text(
        12,
        64,
        `map ${this.tilemap.width}x${this.tilemap.height} tiles (${this.tilemap.widthInPixels}x${this.tilemap.heightInPixels}px)\nnon-empty tiles: ${nonEmpty}`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 3,
        },
      )
      .setScrollFactor(0)
      .setDepth(100_001)
      .setAlpha(0.95);

    // Simple on-screen hint
    const hint = this.add
      .text(12, 12, 'Move: WASD / Arrows\nDepth: sorted by Y', {
        fontFamily: 'system-ui, Segoe UI, Roboto, Arial, sans-serif',
        fontSize: '14px',
        color: '#e6e6e6',
      })
      .setScrollFactor(0)
      .setAlpha(0.9);

    hint.setDepth(10_000);
  }

  update(_time: number, deltaMs: number) {
    // Keep the perceived movement roughly consistent when scaling the world up.
    const speed = 140 * WORLD_SCALE;

    const left = this.cursors.left?.isDown || this.wasd.A.isDown;
    const right = this.cursors.right?.isDown || this.wasd.D.isDown;
    const up = this.cursors.up?.isDown || this.wasd.W.isDown;
    const down = this.cursors.down?.isDown || this.wasd.S.isDown;

    let vx = 0;
    let vy = 0;

    if (left) vx -= 1;
    if (right) vx += 1;
    if (up) vy -= 1;
    if (down) vy += 1;

    // Normalize diagonal
    if (vx !== 0 && vy !== 0) {
      const inv = 1 / Math.sqrt(2);
      vx *= inv;
      vy *= inv;
    }

    // Move the world opposite the input direction so the player appears stationary.
    // Screen-space: Up arrow moves map toward top of screen.
    const dt = deltaMs / 1000;
    const dx = vx * speed * dt;
    const dy = vy * speed * dt;
    this.groundLayer.x -= dx;
    this.groundLayer.y -= dy;

    // Pick facing + animation based on input
    if (vx !== 0 || vy !== 0) {
      if (Math.abs(vx) > Math.abs(vy)) {
        this.lastFacing = vx < 0 ? 'left' : 'right';
      } else {
        this.lastFacing = vy < 0 ? 'up' : 'down';
      }

      const animKey = `walk-${this.lastFacing}`;
      if (this.player.anims.currentAnim?.key !== animKey) {
        this.player.play(animKey);
      } else if (!this.player.anims.isPlaying) {
        this.player.play(animKey);
      }
    } else {
      this.player.stop();
      this.player.setFrame(this.idleFrameForFacing(this.lastFacing));
    }

    // Keep the player locked to the camera center.
    const camCenter = this.cameras.main.getWorldPoint(this.scale.width / 2, this.scale.height / 2);
    this.player.setPosition(camCenter.x, camCenter.y - 10);
    this.player.setVelocity(0, 0);

    // Depth sorting by Y
    this.player.setDepth(this.player.y);

    // Debug refresh
    if (this.debugWorldGraphics) this.drawWorldDebug();
    if (this.debugCamText) {
      const cam = this.cameras.main;
      this.debugCamText.setText(
        `cam scroll ${cam.scrollX.toFixed(1)},${cam.scrollY.toFixed(1)}\n` +
          `cam worldView ${cam.worldView.x.toFixed(1)},${cam.worldView.y.toFixed(1)} ${cam.worldView.width.toFixed(1)}x${cam.worldView.height.toFixed(1)}\n` +
          `zoom ${cam.zoom.toFixed(2)}`,
      );
    }
  }

  private createDebugMarkers() {
    // Screen-space overlay grid (top-left is 0,0 of the canvas)
    this.debugScreenOverlay?.destroy(true);
    this.debugScreenOverlay = this.add.container(0, 0).setScrollFactor(0).setDepth(100_000);

    const overlayGfx = this.add.graphics().setScrollFactor(0);
    this.debugScreenOverlay.add(overlayGfx);

    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    };

    overlayGfx.clear();

    const w = this.scale.width;
    const h = this.scale.height;
    const step = 200;

    overlayGfx.lineStyle(1, 0xffffff, 0.15);
    for (let x = 0; x <= w; x += step) {
      overlayGfx.beginPath();
      overlayGfx.moveTo(x, 0);
      overlayGfx.lineTo(x, h);
      overlayGfx.strokePath();

      const t = this.add.text(x + 4, 4, `screen ${x},0`, labelStyle).setScrollFactor(0);
      this.debugScreenOverlay.add(t);
    }
    for (let y = 0; y <= h; y += step) {
      overlayGfx.beginPath();
      overlayGfx.moveTo(0, y);
      overlayGfx.lineTo(w, y);
      overlayGfx.strokePath();

      const t = this.add.text(4, y + 4, `screen 0,${y}`, labelStyle).setScrollFactor(0);
      this.debugScreenOverlay.add(t);
    }

    const origin = this.add.text(4, 4, 'screen 0,0', labelStyle).setScrollFactor(0);
    this.debugScreenOverlay.add(origin);

    // Live camera readout (updated in update())
    this.debugCamText?.destroy();
    this.debugCamText = this.add.text(4, 44, '', labelStyle).setScrollFactor(0);
    this.debugScreenOverlay.add(this.debugCamText);

    // World-space markers (move with camera)
    this.debugWorldGraphics?.destroy();
    this.debugWorldGraphics = this.add.graphics().setDepth(99_999);
    this.drawWorldDebug();
  }

  private createPlayerAnimations() {
    // Sheet is 4x4 frames:
    // Row 1: down (frames 0-3)
    // Row 2: up   (frames 4-7)
    // Row 3: left (frames 8-11)
    // Row 4: right(frames 12-15)
    const defs: Array<{ key: string; start: number; end: number }> = [
      { key: 'walk-down', start: 0, end: 3 },
      { key: 'walk-up', start: 4, end: 7 },
      { key: 'walk-left', start: 8, end: 11 },
      { key: 'walk-right', start: 12, end: 15 },
    ];

    for (const def of defs) {
      if (this.anims.exists(def.key)) continue;
      this.anims.create({
        key: def.key,
        frames: this.anims.generateFrameNumbers('player', { start: def.start, end: def.end }),
        frameRate: 8,
        repeat: -1,
      });
    }
  }

  private idleFrameForFacing(facing: 'down' | 'up' | 'left' | 'right'): number {
    switch (facing) {
      case 'down':
        return 0;
      case 'up':
        return 4;
      case 'left':
        return 8;
      case 'right':
        return 12;
    }
  }

  private drawWorldDebug() {
    if (!this.debugWorldGraphics) return;
    this.debugWorldGraphics.clear();

    // World origin crosshair at (0,0)
    this.debugWorldGraphics.lineStyle(2, 0xff66ff, 1);
    this.debugWorldGraphics.strokeLineShape(new Phaser.Geom.Line(-20, 0, 20, 0));
    this.debugWorldGraphics.strokeLineShape(new Phaser.Geom.Line(0, -20, 0, 20));

    // Map bounds
    const b = this.groundLayer.getBounds();
    this.debugWorldGraphics.lineStyle(2, 0x66ffcc, 0.9);
    this.debugWorldGraphics.strokeRect(b.x, b.y, b.width, b.height);

    // Player marker
    this.debugWorldGraphics.lineStyle(2, 0xffcc66, 0.9);
    this.debugWorldGraphics.strokeCircle(this.player.x, this.player.y, 10);
  }
}
