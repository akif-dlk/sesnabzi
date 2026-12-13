/**
 * Bir ses sonucunun bugünkü sonuçlarla karşılaştırılabilir olup olmadığı.
 * İki şart: skoru üreten model sürümü ve özellik çıkarım yöntemi sürümü bugünküyle aynı olmalı
 * (tur 5, bulgu 2: tur 4'te ölçüm yöntemi değişti ama model sürümü aynı kaldı; aynı ses eski
 * yöntemle 75, yeni yöntemle 90 alıyordu).
 */
import { FEATURE_VERSION } from './audio/features.js'
import { MODEL } from './predictor.js'

export { FEATURE_VERSION }

/** @param {{ modelVersion?: string, featureVersion?: string } | null | undefined} voice */
export const isCurrentVoice = (voice, modelVersion = MODEL.version, featureVersion = FEATURE_VERSION) =>
  !!voice && voice.modelVersion === modelVersion && voice.featureVersion === featureVersion
