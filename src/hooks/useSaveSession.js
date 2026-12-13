import { useCallback } from 'react'
import { useAppData } from '../context/AppDataContext'
import { combineScores, sessionParts } from '../lib/scoring'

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
        const { contour = [], scaled: _scaled, ...voice } = clean.voice
        const step = Math.max(1, Math.ceil(contour.length / 120))
        clean.voice = { ...voice, contour: contour.filter((_, i) => i % step === 0) }
      }
      const combined = combineScores(sessionParts(clean))
      return addSession({ ...clean, combined })
    },
    [addSession],
  )
}
