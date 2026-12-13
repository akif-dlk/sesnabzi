import { useCallback } from 'react'
import { useAppData } from '../context/AppDataContext'
import { combineScores, sessionParts } from '../lib/scoring'
import { MODEL } from '../lib/predictor'
import { FEATURE_VERSION } from '../lib/audio/features'

/**
 * Test sonuçlarını birleşik skorla birlikte kaydeden yardımcı kanca.
 * Ses verisindeki büyük perde eğrisi depolama alanını korumak için seyreltilir.
 * @returns {(data: object) => string} kaydedilen oturumun kimliği
 */
export function useSaveSession() {
  const { addSession } = useAppData()
  return useCallback(
    (data) => {
      const clean = { ...data }
      if (clean.voice) {
        const { contour = [], ...voice } = clean.voice
        const step = Math.max(1, Math.ceil(contour.length / 120))
        // Skoru üreten model ve ölçüm yöntemi sürümleri kaydedilir: biri değişirse eski skorlar ayırt edilebilir
        clean.voice = { ...voice, modelVersion: MODEL.version, featureVersion: FEATURE_VERSION, contour: contour.filter((_, i) => i % step === 0) }
      }
      const combined = combineScores(sessionParts(clean))
      return addSession({ ...clean, combined })
    },
    [addSession],
  )
}
