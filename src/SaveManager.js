const CHAVE_SAVE = 'meu_jogo_roguelike_save';
const CHAVE_CONFIG = 'meu_jogo_roguelike_config';

export const SaveManager = {
    // Valores padrão
    dadosPadrao() {
        return {
            nivelVelocidade: 0, // +15 de velocidade por nível
            nivelAtaque: 0,     // -30ms de cadência (atira mais rápido) ou +1 dano
            nivelVida: 0,       // +1 coração máximo por nível
            moedasOuPontos: 0   // Opcional: caso queiras custo nos upgrades
        };
    },

    configPadrao() {
        return {
            volume: 0.5 // 0.0 a 1.0
        };
    },

    // --- SAVE / LOAD DO PROGRESSO (UPGRADES) ---
    salvarProgresso(dados) {
        const json = JSON.stringify(dados, null, 2);
        localStorage.setItem(CHAVE_SAVE, json);
        console.log('Jogo salvo em JSON:', json);
    },

    carregarProgresso() {
        const json = localStorage.getItem(CHAVE_SAVE);
        if (!json) return null;
        return JSON.parse(json);
    },

    novoJogo() {
        const zerado = this.dadosPadrao();
        this.salvarProgresso(zerado);
        return zerado;
    },

    // --- SAVE / LOAD DAS CONFIGURAÇÕES (VOLUME) ---
    salvarConfig(config) {
        const json = JSON.stringify(config, null, 2);
        localStorage.setItem(CHAVE_CONFIG, json);
    },

    carregarConfig() {
        const json = localStorage.getItem(CHAVE_CONFIG);
        return json ? JSON.parse(json) : this.configPadrao();
    },

    // Calcula os status reais da personagem com base nos upgrades
    calcularStatus(dados) {
        return {
            velocidade: 75 + dados.nivelVelocidade * 20,
            cadenciaTiro: Math.max(80, 250 - dados.nivelAtaque * 35),
            vidaMaxima: 3 + dados.nivelVida
        };
    }
};