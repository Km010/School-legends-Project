// main.js - starts Phaser. All the real work is in the scene-*.js files.
// Pixel-art mode keeps scaled sprites crisp.

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: "game",
  backgroundColor: "#0b1020",
  pixelArt: true,
  render: { pixelArt: true },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, FlagScene, WorldScene, RoomScene, CorridorScene, Bldg9Scene, Bldg6Scene, ToiletScene, GardenScene, ShoeShopScene, MomochaScene, HallScene, CampusScene, BattleScene, ArenaScene]
});

GFX.watch(game);      // on AUTO graphics, the game steps down a level by itself if it keeps running slowly
