import VoiceTest from '../../components/tests/VoiceTest'
import StandaloneTest from './StandaloneTest'

export default function VoiceTestPage() {
  return <StandaloneTest testKey="voice" Component={VoiceTest} />
}
