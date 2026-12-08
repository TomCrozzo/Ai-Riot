import { SaveManager } from '../SaveManager.js';

export default class CenaUpgrade extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaUpgrade' });
    }

    init(data) {
        this.dadosSave = data.dadosSave;
    }

    create() {
        const { width, height } = this.scale;

        // Fundo semitransparente para ver a tela estática do jogo por baixo
        this.add.rectangle(0, 0, width, height, 0x000000, 0.65).setOrigin(0);

        this.add.text(width / 2, 60, 'ESCOLHA UM UPGRADE', {
            fontSize: '30px',
            color: '#00ffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const opcoes = [
            {
                titulo: 'VELOCIDADE',
                desc: `Nível atual: ${this.dadosSave.nivelVelocidade}\n(+20 Vel. Movimento)`,
                cor: 0x2266aa,
                acao: () => { this.dadosSave.nivelVelocidade++; }
            },
            {
                titulo: 'ATAQUE',
                desc: `Nível atual: ${this.dadosSave.nivelAtaque}\n(+Cadência de Tiro)`,
                cor: 0xaa3333,
                acao: () => { this.dadosSave.nivelAtaque++; }
            },
            {
                titulo: 'VIDA',
                desc: `Nível atual: ${this.dadosSave.nivelVida}\n(+1 Coração Máximo)`,
                cor: 0x228844,
                acao: () => { this.dadosSave.nivelVida++; }
            }
        ];

        // Desenha os 3 retângulos lado a lado
        const larguraCard = 210;
        const alturaCard = 230;
        const espacamento = 240;
        const inicioX = width / 2 - espacamento;

        opcoes.forEach((op, index) => {
            const cx = inicioX + index * espacamento;
            const cy = height / 2 - 10;

            const card = this.add.rectangle(cx, cy, larguraCard, alturaCard, op.cor)
                .setStrokeStyle(3, 0xffffff)
                .setInteractive({ useHandCursor: true });

            this.add.text(cx, cy - 65, op.titulo, {
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5);

            this.add.text(cx, cy + 10, op.desc, {
                fontSize: '15px',
                color: '#eeeeee',
                align: 'center'
            }).setOrigin(0.5);

            card.on('pointerover', () => card.setScale(1.05));
            card.on('pointerout', () => card.setScale(1));
            card.on('pointerdown', () => {
                op.acao();
                // Reinicia a CenaMundo já com os novos status e começa a Wave 1
                this.scene.stop('CenaUpgrade');
                this.scene.get('CenaMundo').scene.restart({
                    dadosSave: this.dadosSave,
                    modoUpgrade: false
                });
            });
        });

        // Botão SALVAR (grava o JSON atual)
        const txtFeedback = this.add.text(width / 2, height - 110, '', {
            fontSize: '16px',
            color: '#00ff88'
        }).setOrigin(0.5);

        const btnSalvar = this.add.text(width / 2 - 100, height - 60, 'Salvar Jogo', {
            fontSize: '20px',
            backgroundColor: '#224433',
            padding: { x: 16, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btnSalvar.on('pointerdown', () => {
            SaveManager.salvarProgresso(this.dadosSave);
            txtFeedback.setText('Progresso salvo no JSON com sucesso!');
        });

        // Botão VOLTAR AO MENU (com aviso se não salvou)
        const btnMenu = this.add.text(width / 2 + 100, height - 60, 'Menu Principal', {
            fontSize: '20px',
            backgroundColor: '#332222',
            padding: { x: 16, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btnMenu.on('pointerdown', () => {
            this.scene.stop('CenaUpgrade');
            this.scene.stop('CenaHud');
            this.scene.start('CenaMenu');
        });
    }
}