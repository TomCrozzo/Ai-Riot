import { SaveManager } from '../SaveManager.js';

class CenaMundo extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaMundo' });
    }

    init(data) {
        this.dadosSave = data?.dadosSave || SaveManager.dadosPadrao();
        this.modoUpgrade = data?.modoUpgrade || false;
        this.status = SaveManager.calcularStatus(this.dadosSave);

        this.pontuacaoAtual = 0;

        // Se vier explicitamente 0 (novo jogo), reseta no registry; senão lê o valor acumulado
        if (data?.mortesNaRun === 0) {
            this.registry.set('mortesNaRun', 0);
        }
        this.mortesNaRun = this.registry.get('mortesNaRun') || 0;

        this.bossAtivo = null;
        this.faseBoss = 1;
    }

    create() {
        // Música da arena
        if (!this.sound.get('musica-geral')?.isPlaying) {
            this.sound.stopAll();
            if (this.cache.audio.exists('musica-geral')) {
                this.sound.play('musica-geral', { loop: true, volume: 0.7 });
            }
        }

        this.vidaJogador = this.status.vidaMaxima;
        this.invulneravel = false;

        // Mapa
        const mapaImg = this.add.image(0, 0, 'tiles').setOrigin(0, 0);
        const mapa = this.make.tilemap({ key: 'map' });

        // Caixas (paredes)
        const paredes = this.physics.add.staticGroup();
        const camadaCaixas = mapa.getObjectLayer('obejtos');

        if (camadaCaixas) {
            camadaCaixas.objects.forEach((obj) => {
                const w = obj.width || 32;
                const h = obj.height || 32;
                const caixa = this.add.zone(obj.x + w / 2, obj.y + h / 2, w, h);
                this.physics.add.existing(caixa, true);
                caixa.body.setSize(w, h);
                caixa.body.updateFromGameObject();
                paredes.add(caixa);
            });
        }

        // Limite circular da arena
        const camadaLimite = mapa.getObjectLayer('Arena');
        const circuloObj = camadaLimite?.objects.find((obj) => obj.ellipse) || camadaLimite?.objects?.[0];

        if (circuloObj) {
            this.arenaLimite = {
                cx: circuloObj.x + circuloObj.width / 2,
                cy: circuloObj.y + circuloObj.height / 2,
                rx: circuloObj.width / 2,
                ry: circuloObj.height / 2
            };
        }

        // Jogador
        this.player = this.physics.add.sprite(
            mapaImg.width / 2,
            mapaImg.height / 2,
            'player',
            0
        );
        this.player.setScale(0.3);
        this.player.body.setSize(this.player.width * 0.5, this.player.height * 0.45);
        this.player.body.setOffset(this.player.width * 0.25, this.player.height * 0.5);
        this.player.setDepth(10);

        this.physics.world.setBounds(0, 0, mapaImg.width, mapaImg.height);
        this.player.setCollideWorldBounds(true);

        // Grupos
        this.tiros = this.physics.add.group();
        this.inimigos = this.physics.add.group();
        this.physics.add.collider(this.inimigos, paredes);
        this.physics.add.collider(this.inimigos, this.inimigos);

        this.tirosInimigos = this.physics.add.group();
        this.physics.add.collider(this.tirosInimigos, paredes, (tiro) => tiro.destroy());

        this.physics.add.overlap(
            this.player,
            this.tirosInimigos,
            (player, tiro) => {
                tiro.destroy();
                this.receberDano(player, tiro);
            },
            null,
            this
        );

        // Waves normais + Wave 5 (Boss Final)
        this.configWaves = [
            { total: 20, tipos: ['robo-threelegs'] },
            { total: 25, tipos: ['robo-threelegs', 'robo-droneazul'] },
            { total: 30, tipos: ['robo-threelegs', 'robo-droneazul', 'robo-droneciclope'] },
            { total: 40, tipos: ['robo-threelegs', 'robo-droneazul', 'robo-droneciclope'] },
            { isBoss: true } // Wave 5: Boss Final
        ];

        // Controlos
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        this.direcaoMira = 'down';
        this.ultimoTiro = 0;
        this.cadenciaTiro = this.status.cadenciaTiro;

        // Colisões
        this.physics.add.collider(this.tiros, paredes, (tiro) => tiro.destroy());
        this.physics.add.overlap(this.tiros, this.inimigos, this.acertarInimigo, null, this);
        this.physics.add.overlap(this.player, this.inimigos, this.receberDano, null, this);
        this.physics.add.collider(this.player, paredes);

        // Câmera
        this.cameras.main.setBounds(0, 0, mapaImg.width, mapaImg.height);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.setZoom(2);

        // HUD e Placar de Pontos/Boss
        this.scene.launch('CenaHud');
        this.criarHudPontuacaoEBoss();

        // Inicia Upgrades ou Wave 1
        if (this.modoUpgrade) {
            this.scene.launch('CenaUpgrade', { dadosSave: this.dadosSave });
        } else {
            this.waveAtual = 0;
            this.iniciarWave(this.waveAtual);
        }
    }

    criarHudPontuacaoEBoss() {
        // Texto fixo na tela mostrando Pontos e Penalidade de Mortes
        this.textoPontos = this.add.text(16, 56, this.formatarTextoPontos(), {
            fontFamily: 'Courier New, monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fff1e6',
            backgroundColor: 'rgba(61, 35, 20, 0.75)',
            padding: { x: 6, y: 4 }
        }).setScrollFactor(0).setDepth(30);

        // Barra de vida do Boss (começa invisível até a Wave 5)
        const cx = this.scale.width / 2;
        this.bossHudContainer = this.add.container(cx, 32).setScrollFactor(0).setDepth(30).setVisible(false);

        const fundoBarra = this.add.rectangle(0, 0, 220, 14, 0x3d2314).setStrokeStyle(2, 0xeddcd2);
        this.barraVidaBoss = this.add.rectangle(-108, 0, 216, 10, 0xd9381e).setOrigin(0, 0.5);
        this.textoFaseBoss = this.add.text(0, -14, 'TITÃ DESÉRTICO // FASE 1', {
            fontFamily: 'Courier New, monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#fff1e6',
            stroke: '#3d2314',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.bossHudContainer.add([fundoBarra, this.barraVidaBoss, this.textoFaseBoss]);
    }

    //saber o numero de mortes no final da run
    formatarTextoPontos() {
        const penalidade = this.mortesNaRun * 5;
        return `ABATES: ${this.pontuacaoAtual} | MORTES: ${this.mortesNaRun} (-${penalidade} pts)`;
    }

    update(time) {
        if (this.modoUpgrade) return;

        const velocidade = this.status.velocidade;
        this.player.setVelocity(0, 0);

        let movX = 0;
        let movY = 0;

        if (this.wasd.left.isDown) movX = -velocidade;
        else if (this.wasd.right.isDown) movX = velocidade;

        if (this.wasd.up.isDown) movY = -velocidade;
        else if (this.wasd.down.isDown) movY = velocidade;

        if (movX !== 0 && movY !== 0) {
            movX *= Math.SQRT1_2;
            movY *= Math.SQRT1_2;
        }
        this.player.setVelocity(movX, movY);

        // Mira e tiro
        let atirando = false;

        if (this.cursors.left.isDown) { this.direcaoMira = 'left'; atirando = true; }
        else if (this.cursors.right.isDown) { this.direcaoMira = 'right'; atirando = true; }
        else if (this.cursors.up.isDown) { this.direcaoMira = 'up'; atirando = true; }
        else if (this.cursors.down.isDown) { this.direcaoMira = 'down'; atirando = true; }
        else {
            if (movX < 0) this.direcaoMira = 'left';
            else if (movX > 0) this.direcaoMira = 'right';
            else if (movY < 0) this.direcaoMira = 'up';
            else if (movY > 0) this.direcaoMira = 'down';
        }

        // Animação do jogador
        const estaAndando = (movX !== 0 || movY !== 0);
        if (estaAndando) {
            if (this.direcaoMira === 'left') this.player.anims.play('esquerdadireita', true);
            else if (this.direcaoMira === 'right') this.player.anims.play('direitaesquerda', true);
            else if (this.direcaoMira === 'up') this.player.anims.play('up', true);
            else if (this.direcaoMira === 'down') this.player.anims.play('down', true);
        } else {
            this.player.anims.stop();
            if (this.direcaoMira === 'left') this.player.setFrame(3);
            else if (this.direcaoMira === 'right') this.player.setFrame(1);
            else if (this.direcaoMira === 'up') this.player.setFrame(2);
            else if (this.direcaoMira === 'down') this.player.setFrame(0);
        }

        if (atirando && time > this.ultimoTiro + this.cadenciaTiro) {
            this.atirar();
            this.ultimoTiro = time;
        }

        // Limite circular do jogador
        if (this.arenaLimite && this.player) {
            const { cx, cy, rx, ry } = this.arenaLimite;
            const dx = (this.player.x - cx) / rx;
            const dy = (this.player.y - cy) / ry;
            const distNormalizada = Math.hypot(dx, dy);

            if (distNormalizada > 1) {
                this.player.x = cx + (dx / distNormalizada) * rx;
                this.player.y = cy + (dy / distNormalizada) * ry;
            }
        }

        this.limparTirosForaArena(this.tiros);
        this.limparTirosForaArena(this.tirosInimigos);

        // IA dos inimigos e do BOSS
        this.inimigos.getChildren().forEach((inimigo) => {
            if (!inimigo.active) return;

            const tipo = inimigo.getData('tipo');

            if (tipo === 'boss-final') {
                this.atualizarIABoss(inimigo, time);
            } else if (tipo === 'robo-droneazul') {
                const distancia = Phaser.Math.Distance.Between(inimigo.x, inimigo.y, this.player.x, this.player.y);
                const alcanceAtaque = 110;
                const distanciaMinima = 75;
                const velocidadeDrone = 55;

                if (distancia > alcanceAtaque) {
                    this.physics.moveToObject(inimigo, this.player, velocidadeDrone);
                } else if (distancia < distanciaMinima) {
                    const anguloFuga = Phaser.Math.Angle.Between(this.player.x, this.player.y, inimigo.x, inimigo.y);
                    this.physics.velocityFromRotation(anguloFuga, velocidadeDrone, inimigo.body.velocity);
                } else {
                    inimigo.setVelocity(0, 0);
                    if (time > inimigo.getData('ultimoTiro') + 1800) {
                        this.atirarInimigo(inimigo, 140);
                        inimigo.setData('ultimoTiro', time);
                    }
                }
            } else if (tipo === 'robo-droneciclope') {
                const distancia = Phaser.Math.Distance.Between(inimigo.x, inimigo.y, this.player.x, this.player.y);
                const alcanceCurto = 65;
                const velocidadeCiclope = 48;

                if (distancia > alcanceCurto) {
                    this.physics.moveToObject(inimigo, this.player, velocidadeCiclope);
                } else {
                    inimigo.setVelocity(0, 0);
                    if (time > inimigo.getData('ultimoTiro') + 160) {
                        this.atirarCiclope(inimigo, 175);
                        inimigo.setData('ultimoTiro', time);
                    }
                }
            } else {
                this.physics.moveToObject(inimigo, this.player, 35);
            }
        });
    }

    // =========================================================
    // BOSS FINAL (3 FASES)
    // =========================================================

    spawnarBossFinal() {
        const pos = this.obterPosicaoAleatoriaArena();
        const texturaBoss = 'robo-boss';

        const hpMaximo = 45;
        const boss = this.inimigos.create(pos.x, pos.y, texturaBoss);
        boss.setScale(0.95);
        boss.setTint(0xffb703); // Destaque dourado/alaranjado
        boss.setDepth(11);

        boss.setData('tipo', 'boss-final');
        boss.setData('hp', hpMaximo);
        boss.setData('hpMaximo', hpMaximo);
        boss.setData('ultimoTiro', 0);

        this.bossAtivo = boss;
        this.faseBoss = 1;
        this.bossHudContainer.setVisible(true);
    }

    atualizarIABoss(boss, time) {
        const hp = boss.getData('hp');
        const hpMax = boss.getData('hpMaximo');
        const percentual = hp / hpMax;

        // Define a fase atual conforme a vida restante
        let novaFase = 1;
        if (percentual <= 0.33) novaFase = 3;
        else if (percentual <= 0.66) novaFase = 2;

        if (novaFase !== this.faseBoss) {
            this.faseBoss = novaFase;
            this.textoFaseBoss.setText(`TITÃ DESÉRTICO // FASE ${this.faseBoss}`);

            // Efeito visual de troca de fase
            this.cameras.main.shake(250, 0.008);
            if (this.faseBoss === 2) boss.setTint(0xfb8500);
            if (this.faseBoss === 3) boss.setTint(0xd90429);
        }

        const distancia = Phaser.Math.Distance.Between(boss.x, boss.y, this.player.x, this.player.y);

        // FASE 1: Corre rápido e tenta encostar no personagem
        if (this.faseBoss === 1) {
            const velocidadeInvestida = 88; // Bem mais rápido que os inimigos comuns (35-55)
            this.physics.moveToObject(boss, this.player, velocidadeInvestida);
        }
        // FASE 2: Atira 1 por 1, mais rápido que o drone azul
        else if (this.faseBoss === 2) {
            const velocidadeFase2 = 75;
            if (distancia > 115) {
                this.physics.moveToObject(boss, this.player, velocidadeFase2);
            } else if (distancia < 80) {
                const anguloFuga = Phaser.Math.Angle.Between(this.player.x, this.player.y, boss.x, boss.y);
                this.physics.velocityFromRotation(anguloFuga, velocidadeFase2, boss.body.velocity);
            } else {
                boss.setVelocity(0, 0);
            }

            // Cadência rápida (750ms vs 1800ms do drone comum) e projétil veloz (210)
            if (time > boss.getData('ultimoTiro') + 750) {
                this.atirarInimigo(boss, 210);
                boss.setData('ultimoTiro', time);
            }
        }
        // FASE 3: Rajada estilo drone ciclope, mais rápido e atirando mais rápido
        else if (this.faseBoss === 3) {
            const velocidadeFase3 = 82; // Muito mais rápido que os 48 do ciclope comum
            if (distancia > 85) {
                this.physics.moveToObject(boss, this.player, velocidadeFase3);
            } else {
                boss.setVelocity(0, 0);
            }

            // Rajada frenética (95ms vs 160ms do ciclope comum) e projétil rápido (230)
            if (time > boss.getData('ultimoTiro') + 95) {
                this.atirarCiclope(boss, 230);
                boss.setData('ultimoTiro', time);
            }
        }
    }

    // =========================================================
    // WAVES, TIROS E PONTUAÇÃO
    // =========================================================

    limparTirosForaArena(grupoTiros) {
        if (!this.arenaLimite) return;
        const { cx, cy, rx, ry } = this.arenaLimite;
        grupoTiros.getChildren().forEach((tiro) => {
            const dx = (tiro.x - cx) / rx;
            const dy = (tiro.y - cy) / ry;
            if (Math.hypot(dx, dy) > 1.05) tiro.destroy();
        });
    }

    iniciarWave(indice) {
        const dadosWave = this.configWaves[indice];
        if (!dadosWave) return;

        // Wave 5: Boss Final
        if (dadosWave.isBoss) {
            this.spawnarBossFinal();
            return;
        }

        const escalasPorTipo = {
            'robo-threelegs': 0.8,
            'robo-droneazul': 0.8,
            'robo-droneciclope': 0.45
        };

        for (let i = 0; i < dadosWave.total; i++) {
            const tipoAleatorio = Phaser.Utils.Array.GetRandom(dadosWave.tipos);
            const pos = this.obterPosicaoAleatoriaArena();

            let hpInicial = 3;
            if (tipoAleatorio === 'robo-droneazul') hpInicial = 2;
            else if (tipoAleatorio === 'robo-droneciclope') hpInicial = 4;

            const inimigo = this.inimigos.create(pos.x, pos.y, tipoAleatorio);
            inimigo.setScale(escalasPorTipo[tipoAleatorio] ?? 0.8);

            inimigo.setData('tipo', tipoAleatorio);
            inimigo.setData('hp', hpInicial);
            inimigo.setData('ultimoTiro', 0);
        }
    }

    obterPosicaoAleatoriaArena() {
        if (!this.arenaLimite) {
            return { x: Phaser.Math.Between(100, 400), y: Phaser.Math.Between(100, 400) };
        }

        const { cx, cy, rx, ry } = this.arenaLimite;
        let x, y, distJogador;

        do {
            const angulo = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const raioNorm = Math.sqrt(Math.random()) * 0.85;

            x = cx + Math.cos(angulo) * rx * raioNorm;
            y = cy + Math.sin(angulo) * ry * raioNorm;

            distJogador = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y);
        } while (distJogador < 120);

        return { x, y };
    }

    atirar() {
        const configDirecao = {
            left:  { offsetX: -14, offsetY: 4,   velX: -300, velY: 0 },
            right: { offsetX: 14,  offsetY: 4,   velX: 300,  velY: 0 },
            up:    { offsetX: 4,   offsetY: -12, velX: 0,    velY: -300 },
            down:  { offsetX: -4,  offsetY: 14,  velX: 0,    velY: 300 }
        };

        const dir = configDirecao[this.direcaoMira];
        const tiro = this.add.circle(this.player.x + dir.offsetX, this.player.y + dir.offsetY, 3, 0x00ffff);
        tiro.setDepth(9);

        this.physics.add.existing(tiro);
        this.tiros.add(tiro);
        tiro.body.setCircle(3);
        tiro.body.setVelocity(dir.velX, dir.velY);
    }

    atirarCiclope(inimigo, velocidadeProj = 175) {
        const anguloBase = Phaser.Math.Angle.Between(inimigo.x, inimigo.y, this.player.x, this.player.y);
        const dispersao = Phaser.Math.FloatBetween(-0.22, 0.22);

        const tiro = this.add.circle(inimigo.x, inimigo.y, 2.5, 0xffaa00);
        tiro.setDepth(9);

        this.physics.add.existing(tiro);
        this.tirosInimigos.add(tiro);
        tiro.body.setCircle(2.5);
        this.physics.velocityFromRotation(anguloBase + dispersao, velocidadeProj, tiro.body.velocity);
    }

    atirarInimigo(inimigo, velocidadeProj = 140) {
        const angulo = Phaser.Math.Angle.Between(inimigo.x, inimigo.y, this.player.x, this.player.y);

        const tiro = this.add.circle(inimigo.x, inimigo.y, 3, 0xff3333);
        tiro.setDepth(9);

        this.physics.add.existing(tiro);
        this.tirosInimigos.add(tiro);
        tiro.body.setCircle(3);
        this.physics.velocityFromRotation(angulo, velocidadeProj, tiro.body.velocity);
    }

    acertarInimigo(tiro, inimigo) {
        tiro.destroy();
        inimigo.incData('hp', -1);

        const isBoss = inimigo.getData('tipo') === 'boss-final';

        // Atualiza barra de vida do Boss
        if (isBoss) {
            const hpAtual = Math.max(0, inimigo.getData('hp'));
            const hpMax = inimigo.getData('hpMaximo');
            this.barraVidaBoss.width = 216 * (hpAtual / hpMax);
        }

        inimigo.setTint(0xff4444);
        this.time.delayedCall(70, () => {
            if (!inimigo.active) return;
            if (!isBoss) inimigo.clearTint();
            else if (this.faseBoss === 1) inimigo.setTint(0xffb703);
            else if (this.faseBoss === 2) inimigo.setTint(0xfb8500);
            else inimigo.setTint(0xd90429);
        });

        if (inimigo.getData('hp') <= 0) {
            inimigo.destroy();

            // Soma pontuação (1 ponto por inimigo comum, 10 pontos pelo Boss)
            this.pontuacaoAtual += isBoss ? 10 : 1;
            this.textoPontos.setText(this.formatarTextoPontos());

            if (isBoss) {
                this.bossHudContainer.setVisible(false);
                this.finalizarJogoComVitoria();
                return;
            }

            if (this.inimigos.countActive(true) === 0) {
                this.proximaWave();
            }
        }
    }

    proximaWave() {
        this.waveAtual++;

        if (this.waveAtual < this.configWaves.length) {
            this.time.delayedCall(2000, () => {
                this.iniciarWave(this.waveAtual);
            });
        }
    }

    finalizarJogoComVitoria() {
        this.scene.stop('CenaHud');

        // Calcula pontuação final descontando a penalidade por mortes (5 pts por morte, mínimo 0)
        const penalidade = this.mortesNaRun * 5;
        const pontuacaoFinal = Math.max(0, this.pontuacaoAtual - penalidade);

        this.scene.start('CenaVitoria', {
            abates: this.pontuacaoAtual,
            mortes: this.mortesNaRun,
            penalidade: penalidade,
            pontuacaoFinal: pontuacaoFinal,
            dadosSave: this.dadosSave
        });
    }

    receberDano(player, inimigo) {
        if (this.invulneravel) return;

        this.vidaJogador--;
        this.invulneravel = true;

        this.events.emit('hud-atualizar-vida', this.vidaJogador);

        this.player.setTint(0xff0000);
        this.tweens.add({
            targets: this.player,
            alpha: 0.4,
            duration: 100,
            yoyo: true,
            repeat: 9,
            onComplete: () => {
                this.player.clearTint();
                this.player.setAlpha(1);
                this.invulneravel = false;
            }
        });

        if (this.vidaJogador <= 0) {
            this.pontuacaoAtual = 0;
            this.mortesNaRun++;
            this.registry.set('mortesNaRun', this.mortesNaRun); // Salva na memória global

            this.scene.stop('CenaHud');
            this.scene.restart({
                dadosSave: this.dadosSave,
                modoUpgrade: true
            });
        }
    }
}

export default CenaMundo;