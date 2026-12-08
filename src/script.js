import CenaConfig from './scenes/CenaConfig.js';
import CenaHud from './scenes/CenaHud.js';
import CenaLoad from './scenes/CenaLoad.js';
import CenaMenu from './scenes/CenaMenu.js';
import CenaMundo from './scenes/CenaMundo.js';
import CenaUpgrade from './scenes/CenaUpgrade.js';
import CenaVitoria from './scenes/CenaVitoria.js';

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: 1280,
    height: 720,
    pixelArt: false, // mude para true ou false conforme preferir o traço
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: [CenaLoad, CenaMundo, CenaHud, CenaConfig, CenaMenu, CenaUpgrade, CenaVitoria]
};

new Phaser.Game(config);