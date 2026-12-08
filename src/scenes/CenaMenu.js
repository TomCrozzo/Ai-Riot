import { SaveManager } from '../SaveManager.js';

class CenaMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaMenu' });
    }

    create() {
        const { width, height } = this.scale;

        // Carrega save e configurações do JSON (localStorage)
        this.dadosSave = this.carregarDadosSave();
        this.configuracoes = this.carregarConfiguracoes();
        this.sound.volume = this.configuracoes.volume;

        // Paleta Pós-Apocalíptica Desértica (Tons Pastéis e Marrons)
        this.CORES = {
            ceuTopo: 0xf4d5b8,      // Pêssego pastel
            ceuBase: 0xe6ccb2,      // Areia pastel
            sol: 0xfff1e6,          // Creme claro
            dunaFundo: 0xcba382,    // Marrom claro pastel
            dunaMedia: 0x9c6644,    // Marrom médio
            chao: 0x582f0e,         // Marrom escuro (terra)
            bordaMetal: 0x3d2314,   // Marrom café
            placaFundo: 0xeddcd2,   // Bege pastel
            placaHover: 0xddb892,   // Areia dourada
            placaDestaque: 0xd4a373,// Ocre suave
            textoPrincipal: '#3d2314',
            textoClaro: '#fff1e6'
        };

        this.desenharCenarioDeserto(width, height);
        this.criarTitulo(width, height);

        // --- OS 5 BOTÕES DO MENU ---
        const inicioY = height * 0.36;
        const espacamento = 48;

        // 1. Iniciar Jogo (reseta tudo para o padrão zerado)
        this.criarBotaoDeserto(width / 2, inicioY, 'INICIAR JOGO', () => {
            this.dadosSave = SaveManager.dadosPadrao();
            this.salvarDadosSave(this.dadosSave);
            this.scene.start('CenaMundo', {
                dadosSave: this.dadosSave,
                modoUpgrade: false
            });
        });

        // 2. Continuar Jogo (carrega o JSON salvo com upgrades e configs)
        this.criarBotaoDeserto(width / 2, inicioY + espacamento, 'CONTINUAR JOGO', () => {
            const saveCarregado = this.carregarDadosSave();
            this.scene.start('CenaMundo', {
                dadosSave: saveCarregado,
                modoUpgrade: true
            });
        });

        // 3. Configurações (abre modal de volume e salva em JSON)
        this.criarBotaoDeserto(width / 2, inicioY + espacamento * 2, 'CONFIGURAÇÕES', () => {
            this.abrirModalConfiguracoes();
        });

        // 4. Salvar (grava o JSON atual e mostra aviso na tela)
        this.criarBotaoDeserto(width / 2, inicioY + espacamento * 3, 'SALVAR JOGO', () => {
            this.salvarDadosSave(this.dadosSave);
            this.salvarConfiguracoes(this.configuracoes);
            this.mostrarNotificacao('PROGRESSO E CONFIGURAÇÕES SALVOS!');
        });

        // 5. Sair do Jogo (avisa que precisa salvar antes de fechar)
        this.criarBotaoDeserto(width / 2, inicioY + espacamento * 4, 'SAIR DO JOGO', () => {
            this.abrirModalSair();
        });

        // Rodapé com controles
        this.add.text(width / 2, height * 0.94, '[WASD] MOVER   •   [SETAS] ATIRAR', {
            fontFamily: 'Courier New, monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#e6ccb2'
        }).setOrigin(0.5);
    }

    // =========================================================
    // GERENCIAMENTO DE JSON (SAVE & CONFIGURAÇÕES)
    // =========================================================

    carregarDadosSave() {
        try {
            if (typeof SaveManager.carregar === 'function') {
                return SaveManager.carregar();
            }
            const raw = localStorage.getItem('save_jogo_deserto');
            return raw ? JSON.parse(raw) : SaveManager.dadosPadrao();
        } catch (e) {
            return SaveManager.dadosPadrao();
        }
    }

    salvarDadosSave(dados) {
        try {
            if (typeof SaveManager.salvar === 'function') {
                SaveManager.salvar(dados);
            } else {
                localStorage.setItem('save_jogo_deserto', JSON.stringify(dados));
            }
        } catch (e) {
            console.error('Erro ao salvar JSON do jogo:', e);
        }
    }

    carregarConfiguracoes() {
        try {
            const raw = localStorage.getItem('config_jogo_deserto');
            return raw ? JSON.parse(raw) : { volume: 0.8 };
        } catch (e) {
            return { volume: 0.8 };
        }
    }

    salvarConfiguracoes(configs) {
        try {
            localStorage.setItem('config_jogo_deserto', JSON.stringify(configs));
            this.sound.volume = configs.volume;
        } catch (e) {
            console.error('Erro ao salvar JSON de configurações:', e);
        }
    }

    // =========================================================
    // CENÁRIO E ELEMENTOS VISUAIS
    // =========================================================

    desenharCenarioDeserto(width, height) {
        const { CORES } = this;

        // Céu em gradiente
        const bg = this.add.graphics();
        bg.fillGradientStyle(CORES.ceuTopo, CORES.ceuTopo, CORES.ceuBase, CORES.ceuBase, 1);
        bg.fillRect(0, 0, width, height);

        // Sol pálido
        this.add.circle(width * 0.75, height * 0.28, 65, CORES.sol, 0.55);
        this.add.circle(width * 0.75, height * 0.28, 90, CORES.sol, 0.2);

        // Ruínas distantes
        const ruinas = this.add.graphics();
        ruinas.fillStyle(0xd5b092, 0.7);
        ruinas.fillRect(width * 0.1, height * 0.36, 26, 130);
        ruinas.fillRect(width * 0.14, height * 0.43, 18, 95);
        ruinas.fillRect(width * 0.85, height * 0.34, 34, 145);
        ruinas.lineStyle(3, 0xd5b092, 0.7);
        ruinas.lineBetween(width * 0.865, height * 0.34, width * 0.89, height * 0.25);

        // Dunas
        const dunas = this.add.graphics();
        dunas.fillStyle(CORES.dunaFundo, 1);
        dunas.beginPath();
        dunas.moveTo(0, height);
        dunas.lineTo(0, height * 0.54);
        dunas.lineTo(width * 0.32, height * 0.47);
        dunas.lineTo(width * 0.74, height * 0.57);
        dunas.lineTo(width, height * 0.49);
        dunas.lineTo(width, height);
        dunas.closePath();
        dunas.fillPath();

        dunas.fillStyle(CORES.dunaMedia, 1);
        dunas.beginPath();
        dunas.moveTo(0, height);
        dunas.lineTo(0, height * 0.68);
        dunas.lineTo(width * 0.45, height * 0.74);
        dunas.lineTo(width * 0.85, height * 0.63);
        dunas.lineTo(width, height * 0.67);
        dunas.lineTo(width, height);
        dunas.closePath();
        dunas.fillPath();

        // Drone azul patrulhando ao fundo
        this.droneFundo = this.add.image(-40, height * 0.28, 'robo-droneazul')
            .setScale(1.0)
            .setAlpha(0.75)
            .setTint(0xe6ccb2);

        // Drone ciclope flutuando à direita
        this.droneLateral = this.add.image(width * 0.86, height * 0.56, 'robo-droneciclope')
            .setScale(0.7)
            .setTint(0xdcb89a);

        this.tweens.add({
            targets: this.droneLateral,
            y: height * 0.58,
            angle: 4,
            duration: 2400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Chão escuro
        const chao = this.add.graphics();
        chao.fillStyle(CORES.chao, 1);
        chao.fillRect(0, height * 0.85, width, height * 0.15);

        // Robô enterrado na areia (sucata)
        this.add.image(width * 0.15, height * 0.84, 'robo-threelegs')
            .setScale(1.4)
            .setAngle(-22)
            .setTint(0x9c6644);

        const monteAreia = this.add.graphics();
        monteAreia.fillStyle(CORES.chao, 1);
        monteAreia.fillEllipse(width * 0.15, height * 0.87, 120, 32);

        // Poeira no vento
        this.particulasAreia = [];
        for (let i = 0; i < 30; i++) {
            const grao = this.add.circle(
                Phaser.Math.Between(0, width),
                Phaser.Math.Between(0, height),
                Phaser.Math.Between(1, 3),
                0xfff1e6,
                Phaser.Math.FloatBetween(0.2, 0.55)
            );
            grao.setData('velX', Phaser.Math.FloatBetween(0.4, 1.3));
            grao.setData('velY', Phaser.Math.FloatBetween(-0.15, 0.15));
            this.particulasAreia.push(grao);
        }
    }

    criarTitulo(width, height) {
        const tituloY = height * 0.16;

        this.add.text(width / 2, tituloY, 'AI RIOT', {
            fontFamily: 'Courier New, monospace',
            fontSize: '38px',
            fontStyle: 'bold',
            color: '#fff1e6',
            stroke: '#7f5539',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(width / 2, tituloY + 32, '— SETOR DESÉRTICO 04 // PROTOCOLO SOBREVIVÊNCIA —', {
            fontFamily: 'Courier New, monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#7f5539'
        }).setOrigin(0.5);
    }

    criarBotaoDeserto(x, y, texto, callback, largura = 260, altura = 38) {
        const { CORES } = this;
        const container = this.add.container(x, y);

        const sombra = this.add.rectangle(3, 3, largura, altura, CORES.bordaMetal);
        const fundo = this.add.rectangle(0, 0, largura, altura, CORES.placaFundo)
            .setStrokeStyle(2.5, CORES.bordaMetal);

        const offsetX = largura / 2 - 8;
        const offsetY = altura / 2 - 8;
        const r1 = this.add.circle(-offsetX, -offsetY, 2, CORES.bordaMetal);
        const r2 = this.add.circle(offsetX, -offsetY, 2, CORES.bordaMetal);
        const r3 = this.add.circle(-offsetX, offsetY, 2, CORES.bordaMetal);
        const r4 = this.add.circle(offsetX, offsetY, 2, CORES.bordaMetal);

        const label = this.add.text(0, 0, texto, {
            fontFamily: 'Courier New, monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: CORES.textoPrincipal
        }).setOrigin(0.5);

        container.add([sombra, fundo, r1, r2, r3, r4, label]);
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
            container.setScale(0.98);
            this.time.delayedCall(80, callback);
        });

        return container;
    }


    abrirModalConfiguracoes() {
        const { width, height } = this.scale;
        const { CORES } = this;

        const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x2b170c, 0.7)
            .setInteractive()
            .setDepth(50);

        const modal = this.add.container(width / 2, height / 2).setDepth(51);

        const caixa = this.add.rectangle(0, 0, 380, 220, CORES.placaFundo)
            .setStrokeStyle(4, CORES.bordaMetal);

        const titulo = this.add.text(0, -75, 'CONFIGURAÇÕES DE ÁUDIO', {
            fontFamily: 'Courier New, monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: CORES.textoPrincipal
        }).setOrigin(0.5);

        let volAtual = Math.round(this.configuracoes.volume * 100);

        const textoVol = this.add.text(0, -15, `VOLUME GERAL: ${volAtual}%`, {
            fontFamily: 'Courier New, monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#7f5539'
        }).setOrigin(0.5);

        // Botões - e + para ajustar volume
        const btnMenos = this.criarBotaoDeserto(-95, -15, '-', () => {
            volAtual = Math.max(0, volAtual - 10);
            textoVol.setText(`VOLUME GERAL: ${volAtual}%`);
            this.configuracoes.volume = volAtual / 100;
            this.sound.volume = this.configuracoes.volume;
        }, 25, 25);

        const btnMais = this.criarBotaoDeserto(95, -15, '+', () => {
            volAtual = Math.min(100, volAtual + 10);
            textoVol.setText(`VOLUME GERAL: ${volAtual}%`);
            this.configuracoes.volume = volAtual / 100;
            this.sound.volume = this.configuracoes.volume;
        }, 25, 25);

        // Botão Salvar e Fechar
        const btnSalvarConfig = this.criarBotaoDeserto(0, 58, 'SALVAR E VOLTAR', () => {
            this.salvarConfiguracoes(this.configuracoes);
            overlay.destroy();
            modal.destroy();
            this.mostrarNotificacao('CONFIGURAÇÕES SALVAS NO JSON!');
        }, 210, 38);

        modal.add([caixa, titulo, textoVol, btnMenos, btnMais, btnSalvarConfig]);
    }

    abrirModalSair() {
        const { width, height } = this.scale;
        const { CORES } = this;

        const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x2b170c, 0.75)
            .setInteractive()
            .setDepth(50);

        const modal = this.add.container(width / 2, height / 2).setDepth(51);

        const caixa = this.add.rectangle(0, 0, 420, 230, CORES.placaFundo)
            .setStrokeStyle(4, CORES.bordaMetal);

        const titulo = this.add.text(0, -75, 'ATENÇÃO // SAIR DO JOGO', {
            fontFamily: 'Courier New, monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#9c2b23'
        }).setOrigin(0.5);

        const aviso = this.add.text(0, -22, 'Lembre-se de salvar seu progresso\nantes de fechar para não perder upgrades!', {
            fontFamily: 'Courier New, monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            align: 'center',
            color: CORES.textoPrincipal
        }).setOrigin(0.5);

        const btnSalvarESair = this.criarBotaoDeserto(0, 35, 'SALVAR E SAIR', () => {
            this.salvarDadosSave(this.dadosSave);
            this.salvarConfiguracoes(this.configuracoes);
            this.fecharAplicacao();
        }, 240, 36);

        const btnSairDireto = this.criarBotaoDeserto(-85, 82, 'SAIR SEM SALVAR', () => {
            this.fecharAplicacao();
        }, 155, 34);

        const btnCancelar = this.criarBotaoDeserto(85, 82, 'CANCELAR', () => {
            overlay.destroy();
            modal.destroy();
        }, 145, 34);

        modal.add([caixa, titulo, aviso, btnSalvarESair, btnSairDireto, btnCancelar]);
    }

    fecharAplicacao() {
        // Funciona em Electron/NW.js ou abas abertas por script; no navegador exibe tela de encerramento
        window.close();
        const { width, height } = this.scale;
        this.add.rectangle(width / 2, height / 2, width, height, 0x3d2314, 1).setDepth(100);
        this.add.text(width / 2, height / 2, 'SISTEMA ENCERRADO.\nPode fechar esta janela com segurança.', {
            fontFamily: 'Courier New, monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            align: 'center',
            color: '#eddcd2'
        }).setOrigin(0.5).setDepth(101);
    }

    mostrarNotificacao(mensagem) {
        const { width, height } = this.scale;
        const aviso = this.add.text(width / 2, height * 0.88, mensagem, {
            fontFamily: 'Courier New, monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fff1e6',
            backgroundColor: '#7f5539',
            padding: { x: 12, y: 6 }
        }).setOrigin(0.5).setDepth(60);

        this.tweens.add({
            targets: aviso,
            alpha: 0,
            y: height * 0.85,
            delay: 1400,
            duration: 600,
            onComplete: () => aviso.destroy()
        });
    }

    update() {
        const { width, height } = this.scale;

        if (this.droneFundo) {
            this.droneFundo.x += 0.45;
            this.droneFundo.y = height * 0.28 + Math.sin(this.time.now * 0.002) * 8;
            if (this.droneFundo.x > width + 50) {
                this.droneFundo.x = -50;
            }
        }

        for (const grao of this.particulasAreia) {
            grao.x += grao.getData('velX');
            grao.y += grao.getData('velY');

            if (grao.x > width) grao.x = 0;
            if (grao.y < 0) grao.y = height;
            if (grao.y > height) grao.y = 0;
        }
    }
}

export default CenaMenu;