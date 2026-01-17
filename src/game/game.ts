import Phaser from 'phaser';
import { WorldMapScene } from './scenes/WorldMapScene';

export function createGame(parent: string) {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 1024,
    height: 768,
    backgroundColor: '#0b1020',
    pixelArt: true,
    physics: {
      default: 'arcade',
      arcade: {
        debug: true,
      },
    },
    scene: [WorldMapScene],
    scale: {
      mode: Phaser.Scale.RESIZE,
    },
  });

  return game;
}
