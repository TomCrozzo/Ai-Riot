import { SaveManager } from '../SaveManager.js';

export default class CenaConfig extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaConfig' });
    }

    create() {
        const { width, height } = this.scale;
        this.config = SaveManager.carregarConfig();

        this.add.rectangle(0, 0, width, height, 0x111118).setOrigin(0);
        this.add.text(width / 2, 100, 'CONFIGURAÇÕES', { fontSize: '32px', color: '#00ffff' }).setOrigin(0.5);

        this.txtVolume = this.add.text(width / 2, 220, `Volume: ${Math.round(this.config.volume * 100)}%`, {
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        // Botões - e + para o volume
        this.criarBotao(width / 2 - 140, 220, ' - ', () => this.alterarVolume(-0.1));
        this.criarBotao(width / 2 + 140, 220, ' + ', () => this.alterarVolume(0.1));

        // Salvar e Voltar
        this.criarBotao(width / 2, 330, 'Salvar Configurações', () => {
            SaveManager.salvarConfig(this.config);
            this.txtVolume.setText(`Volume: ${Math.round(this.config.volume * 100)}% (Salvo!)`);
        });

        this.criarBotao(width / 2, 400, 'Voltar ao Menu', () => {
            this.scene.start('CenaMenu');
        });
    }

    alterarVolume(delta) {
        this.config.volume = Phaser.Math.Clamp(Number((this.config.volume + delta).toFixed(1)), 0, 1);
        this.sound.volume = this.config.volume;
        this.txtVolume.setText(`Volume: ${Math.round(this.config.volume * 100)}%`);
    }

    criarBotao(x, y, texto, callback) {
        const btn = this.add.text(x, y, texto, {
            fontSize: '22px',
            color: '#ffffff',
            backgroundColor: '#222233',
            padding: { x: 15, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', callback);
        return btn;
    }
}