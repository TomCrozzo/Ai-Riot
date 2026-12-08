class CenaLoad extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaLoad' });
    }

    preload() {
        this.load.image('tiles', 'assets/map/map.png');
        this.load.audio('musica-geral', 'assets/backMusic.mp3');
        this.load.tilemapTiledJSON('map', 'assets/map/map.json');
        this.load.image('robo-threelegs', 'assets/TopView_Robot_Asset_Pack/EnemyId_10006_origin.png');
        this.load.image('robo-droneazul', 'assets/TopView_Robot_Asset_Pack/EnemyId_110091_deepblue.png');
        this.load.image('robo-droneciclope', 'assets/TopView_Robot_Asset_Pack/EnemyId_140081.png');
        this.load.image('robo-boss', 'assets/TopView_Robot_Asset_Pack/boss.png');
        this.load.image('hud-rosto', 'assets/hud/Moldura.png');
        this.load.image('coracao-cheio', 'assets/hud/Heart.png');
        this.load.image('coracao-vazio', 'assets/hud/EmptyHeart.png');
        this.load.spritesheet('player', 'assets/SpritesRK2781.png', {
            frameWidth: 142,
            frameHeight: 211,
        });
    }

    create() {
        // Animações globais do jogador
        this.anims.create({
            key: 'esquerdadireita',
            frames: this.anims.generateFrameNumbers('player', { frames: [3, 7, 3, 10] }),
            frameRate: 10,
            repeat: -1
        });
        this.anims.create({
            key: 'direitaesquerda',
            frames: this.anims.generateFrameNumbers('player', { frames: [1, 5, 1, 5] }),
            frameRate: 10,
            repeat: -1
        });
        this.anims.create({
            key: 'up',
            frames: this.anims.generateFrameNumbers('player', { frames: [2, 6, 2, 9] }),
            frameRate: 10,
            repeat: -1
        });
        this.anims.create({
            key: 'down',
            frames: this.anims.generateFrameNumbers('player', { frames: [0, 4, 0, 8] }),
            frameRate: 10,
            repeat: -1
        });

        this.scene.start('CenaMenu');
    }
}

export default CenaLoad;