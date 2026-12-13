/**
 * Mikrofondan gelen ham PCM örneklerini ana iş parçacığına ileten AudioWorklet işlemcisi.
 * Ayrı dosyadır: Blob URL'den yüklenseydi CSP'de script-src blob: izni gerekirdi (değerlendirme turu 3, bulgu 15).
 */
class PcmCollector extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) this.port.postMessage(ch.slice(0))
    return true
  }
}
registerProcessor('pcm-collector', PcmCollector)
