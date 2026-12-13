import modelJson from '../data/model.json'
import { createPredictor } from './model.js'

/** Uygulama genelinde kullanılan hazır model örneği. */
export const predictor = createPredictor(modelJson)
export const MODEL = modelJson
