import { SaveManager } from '../SaveManager.js';

class CenaVitoria extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaVitoria' });
    }

    init(data) {
        this.abates = data?.abates || 0;
        this.mortes = data?.mortes || 0;
        this.penalidade = data?.penalidade || 0;
        this.pontuacaoFinal = data?.pontuacaoFinal || 0;
        this.dadosSave = data?.dadosSave || SaveManager.dadosPadrao();
    }

    create() {
        const { width, height } = this.scale;

        // Salva e compara com a maior pontuação de todos os tempos (JSON)
        const recordeAnterior = this.carregarRecordeJSON();
        const novoRecorde = this.pontuacaoFinal > recordeAnterior;
        const maiorPontuacao = novoRecorde ? this.pontuacaoFinal : recordeAnterior;

        if (novoRecorde) {
            this.salvarRecordeJSON(maiorPontuacao);
        }

        // Fundo temático desértico (tons pastéis e marrons)
        const CORES = {
            ceuTopo: 0xf4d5b8,
            ceuBase: 0xe6ccb2,
            chao: 0x582f0e,
            placaFundo: 0xeddcd2,
            placaHover: 0xddb892,
            bordaMetal: 0x3d2314,
            textoPrincipal: '#3d2314'
        };

        const bg = this.add.graphics();
        bg.fillGradientStyle(CORES.ceuTopo, CORES.ceuTopo, CORES.ceuBase, CORES.ceuBase, 1);
        bg.fillRect(0, 0, width, height);

        bg.fillStyle(CORES.chao, 1);
        bg.fillRect(0, height * 0.85, width, height * 0.15);

        // Painel central de resultados
        this.add.rectangle(width / 2 + 5, height * 0.45 + 5, 440, 290, CORES.bordaMetal);
        this.add.rectangle(width / 2, height * 0.45, 440, 290, CORES.placaFundo)
            .setStrokeStyle(4, CORES.bordaMetal);

        this.add.text(width / 2, height * 0.24, 'MISSÃO CONCLUÍDA!', {
            fontFamily: 'Courier New, monospace',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#fff1e6',
            stroke: '#7f5539',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(width / 2, height * 0.30, 'TITÃ DESÉRTICO DESTRUÍDO', {
            fontFamily: 'Courier New, monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7f5539'
        }).setOrigin(0.5);

        // Detalhamento da Pontuação e Penalidade
        const linhas = [
            `INIMIGOS DERROTADOS: ${this.abates} pts`,
            `PENALIDADE POR MORTES (${this.mortes}x): -${this.penalidade} pts`,
            `----------------------------------`,
            `PONTUAÇÃO FINAL: ${this.pontuacaoFinal} pts`,
            `RECORDE HISTÓRICO: ${maiorPontuacao} pts${novoRecorde ? ' (NOVO!)' : ''}`
        ];

        this.add.text(width / 2, height * 0.47, linhas.join('\n'), {
            fontFamily: 'Courier New, monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            align: 'center',
            lineSpacing: 8,
            color: CORES.textoPrincipal
        }).setOrigin(0.5);

        // Botão 1: Jogar Novamente
        this.criarBotao(width / 2 - 115, height * 0.76, 'JOGAR NOVAMENTE', CORES, () => {
            this.scene.start('CenaMundo', {
                dadosSave: SaveManager.dadosPadrao(),
                modoUpgrade: false,
                mortesNaRun: 0
            });
        });

        // Botão 2: Sair (volta ao menu principal)
        this.criarBotao(width / 2 + 115, height * 0.76, 'SAIR PARA O MENU', CORES, () => {
            this.scene.start('CenaMenu');
        });
    }

    carregarRecordeJSON() {
        try {
            const raw = localStorage.getItem('recorde_jogo_deserto');
            if (!raw) return 0;
            const dados = JSON.parse(raw);
            return dados.maiorPontuacao || 0;
        } catch (e) {
            return 0;
        }
    }

    salvarRecordeJSON(maiorPontuacao) {
        try {
            const payload = {
                maiorPontuacao: maiorPontuacao,
                dataRecorde: new Date().toISOString()
            };
            localStorage.setItem('recorde_jogo_deserto', JSON.stringify(payload));
        } catch (e) {
            console.error('Erro ao salvar recorde JSON:', e);
        }
    }

    criarBotao(x, y, texto, CORES, callback) {
        const largura = 210;
        const altura = 42;
        const container = this.add.container(x, y);

        const sombra = this.add.rectangle(3, 3, largura, altura, CORES.bordaMetal);
        const fundo = this.add.rectangle(0, 0, largura, altura, CORES.placaFundo)
            .setStrokeStyle(3, CORES.bordaMetal);

        const label = this.add.text(0, 0, texto, {
            fontFamily: 'Courier New, monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: CORES.textoPrincipal
        }).setOrigin(0.5);

        container.add([sombra, fundo, label]);
        container.setSize(largura, altura);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', () => {
            fundo.setFillStyle(CORES.placaHover);
            container.setScale(1.03);
        });

        container.on('pointerout', () => {
            fundo.setFillStyle(CORES.placaFundo);
            container.setScale(1);
        });

        container.on('pointerdown', () => {
            this.time.delayedCall(80, callback);
        });
    }
}

export default CenaVitoria;