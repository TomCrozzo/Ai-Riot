class CenaHud extends Phaser.Scene {
    constructor() {
        super({ key: 'CenaHud' });
        this.vidasMaximas = 3;
        this.vidasAtuais = 3;
        this.coracoes = [];
    }

    create() {
        const cenaMundo = this.scene.get('CenaMundo');
        this.vidasMaximas = cenaMundo?.status?.vidaMaxima || 3;
        this.vidasAtuais = this.vidasMaximas;
        this.coracoes = [];

        // Retrato/moldura (290x395) escalado suavemente
        const rosto = this.add.image(16, 16, 'hud-rosto').setOrigin(0, 0);
        rosto.setScale(0.55);

        // Corações posicionados ao lado do retrato (acompanha os upgrades de vida)
        const inicioX = rosto.x + rosto.displayWidth + 12;
        const inicioY = rosto.y + 12;
        const espacamento = 40;

        for (let i = 0; i < this.vidasMaximas; i++) {
            const coracao = this.add
                .image(inicioX + i * espacamento, inicioY, 'coracao-cheio')
                .setOrigin(0, 0);
            this.coracoes.push(coracao);
        }

        cenaMundo.events.on('hud-atualizar-vida', this.atualizarCoracoes, this);

        this.events.once('shutdown', () => {
            cenaMundo.events.off('hud-atualizar-vida', this.atualizarCoracoes, this);
        });
    }

    atualizarCoracoes(vidasRestantes) {
        this.vidasAtuais = Phaser.Math.Clamp(vidasRestantes, 0, this.vidasMaximas);

        this.coracoes.forEach((coracao, index) => {
            const textura = index < this.vidasAtuais ? 'coracao-cheio' : 'coracao-vazio';
            coracao.setTexture(textura);
        });
    }
}

export default CenaHud;