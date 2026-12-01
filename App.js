import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  useAudioRecorder,
  useAudioRecorderState,
  useAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';

// Escalas musicais (multiplicadores de tom/velocidade para criar notas reais)
const ESTILOS_MUSICAIS = {
  pop: {
    nome: 'Pop Animado',
    bpm: 450, // tempo entre cada batida em milissegundos
    notas: [1.0, 1.25, 1.5, 1.25, 1.0, 1.5, 1.66, 1.5], // Acorde maior
  },
  trap: {
    nome: 'Trap / Eletrônico',
    bpm: 350,
    notas: [0.8, 0.8, 1.2, 0.8, 1.5, 1.4, 1.2, 0.8], // Grave + viradas rápidas
  },
  lo_fi: {
    nome: 'Lo-Fi Calmo',
    bpm: 600,
    notas: [1.0, 1.18, 1.4, 1.18, 0.9, 1.18, 1.4, 1.5], // Acorde menor suave
  },
};

export default function App() {
  // 1. ESTADOS DO APLICATIVO
  const [recordedUri, setRecordedUri] = useState(null);
  const [estiloAtual, setEstiloAtual] = useState('pop');
  const [gerandoMusica, setGerandoMusica] = useState(false);
  const [notaAtualIndex, setNotaAtualIndex] = useState(0);

  // Referência para controlar o relógio da música gerada
  const intervaloMusica = useRef(null);

  // 2. HOOK DO GRAVADOR
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder, 200);

  // 3. DOIS REPRODUTORES: Um faz o RITMO (grave) e o outro faz a MELODIA (notas)
  const playerRitmo = useAudioPlayer(recordedUri);
  const playerMelodia = useAudioPlayer(recordedUri);

  // 4. FUNÇÕES DE GRAVAÇÃO
  async function handleStartRecording() {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permissão necessária', 'Libere o microfone para gravar.');
        return;
      }

      pararMusicaGerada();

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível iniciar a gravação.');
    }
  }

  async function handleStopRecording() {
    try {
      await audioRecorder.stop();
      setRecordedUri(audioRecorder.uri);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível finalizar a gravação.');
    }
  }

  // 5. MOTOR QUE GERA A MÚSICA AUTOMATICAMENTE
  function iniciarGeracaoMusical() {
    if (!recordedUri) {
      Alert.alert('Aviso', 'Grave um som curto primeiro (ex: 1 a 2 segundos)!');
      return;
    }

    setGerandoMusica(true);
    let passo = 0;
    const config = ESTILOS_MUSICAIS[estiloAtual];

    intervaloMusica.current = setInterval(() => {
      const notaDaVez = config.notas[passo % config.notas.length];
      setNotaAtualIndex(passo % config.notas.length);

      // TOCA O RITMO (nos passos pares, faz um som mais grave como bumbo)
      if (passo % 2 === 0) {
        playerRitmo.setPlaybackRate(0.75); // Tom grave para simular batida
        playerRitmo.seekTo(0);
        playerRitmo.play();
      }

      // TOCA A MELODIA (muda o tom do seu som conforme a escala musical)
      playerMelodia.setPlaybackRate(notaDaVez);
      playerMelodia.seekTo(0);
      playerMelodia.play();

      passo++;
    }, config.bpm);
  }

  function pararMusicaGerada() {
    if (intervaloMusica.current) {
      clearInterval(intervaloMusica.current);
      intervaloMusica.current = null;
    }
    playerRitmo.pause();
    playerMelodia.pause();
    setGerandoMusica(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎶 SynthVoice AI</Text>
        <Text style={styles.headerSubtitle}>
          Grave 1 som qualquer e o app gera ritmo e melodia automaticamente
        </Text>
      </View>

      {/* Cartão de Status Visual */}
      <View style={styles.statusCard}>
        <Text style={styles.statusLabel}>STATUS DO ESTÚDIO</Text>
        <Text style={styles.statusText}>
          {recorderState.isRecording
            ? '🔴 Gravando amostra de som...'
            : gerandoMusica
            ? `🎵 Gerando Música (${ESTILOS_MUSICAIS[estiloAtual].nome})`
            : recordedUri
            ? '✅ Som capturado! Pronto para gerar música'
            : '⚪ Grave um som curto (palma, voz ou batida)'}
        </Text>

        {/* Barras visuais que dançam conforme a melodia é gerada */}
        {gerandoMusica && (
          <View style={styles.equalizer}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((bar) => (
              <View
                key={bar}
                style={[
                  styles.bar,
                  {
                    height: notaAtualIndex === bar ? 45 : 15,
                    backgroundColor: notaAtualIndex === bar ? '#38BDF8' : '#334155',
                  },
                ]}
              />
            ))}
          </View>
        )}
      </View>

      {/* Seletor de Estilo Musical */}
      <View style={styles.styleSelector}>
        <Text style={styles.sectionTitle}>ESCOLHA O ESTILO DA MÚSICA:</Text>
        <View style={styles.row}>
          {Object.keys(ESTILOS_MUSICAIS).map((chave) => (
            <TouchableOpacity
              key={chave}
              style={[
                styles.styleBtn,
                estiloAtual === chave && styles.styleBtnActive,
              ]}
              onPress={() => {
                setEstiloAtual(chave);
                if (gerandoMusica) {
                  pararMusicaGerada();
                }
              }}
            >
              <Text style={styles.styleBtnText}>
                {ESTILOS_MUSICAIS[chave].nome}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Botões de Controle */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[
            styles.btn,
            recorderState.isRecording ? styles.btnStop : styles.btnRecord,
          ]}
          onPress={
            recorderState.isRecording
              ? handleStopRecording
              : handleStartRecording
          }
        >
          <Text style={styles.btnText}>
            {recorderState.isRecording
              ? '⏹ Parar Gravação'
              : '🎙 1. Gravar Som Base (1 a 2 seg)'}
          </Text>
        </TouchableOpacity>

        {recordedUri && !recorderState.isRecording && (
          <TouchableOpacity
            style={[
              styles.btn,
              gerandoMusica ? styles.btnStop : styles.btnGenerate,
            ]}
            onPress={
              gerandoMusica ? pararMusicaGerada : iniciarGeracaoMusical
            }
          >
            <Text style={styles.btnText}>
              {gerandoMusica
                ? '⏹ Parar Música'
                : '✨ 2. Gerar Música Automaticamente'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 25,
  },
  header: { alignItems: 'center' },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#F8FAFC' },
  headerSubtitle: { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginTop: 4 },
  statusCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  statusLabel: { fontSize: 12, fontWeight: 'bold', color: '#38BDF8', marginBottom: 8 },
  statusText: { fontSize: 16, color: '#F1F5F9', textAlign: 'center', fontWeight: '600' },
  equalizer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 50,
    gap: 6,
    marginTop: 20,
  },
  bar: { width: 12, borderRadius: 6 },
  styleSelector: { gap: 8 },
  sectionTitle: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold' },
  row: { flexDirection: 'row', gap: 8 },
  styleBtn: {
    flex: 1,
    backgroundColor: '#1E293B',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  styleBtnActive: { backgroundColor: '#0284C7', borderColor: '#38BDF8' },
  styleBtnText: { color: '#FFF', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  buttonContainer: { gap: 12 },
  btn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  btnRecord: { backgroundColor: '#2563EB' },
  btnStop: { backgroundColor: '#EF4444' },
  btnGenerate: { backgroundColor: '#10B981' },
  btnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});