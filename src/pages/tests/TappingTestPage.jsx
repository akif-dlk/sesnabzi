import TappingTest from '../../components/tests/TappingTest'
import StandaloneTest from './StandaloneTest'

export default function TappingTestPage() {
  return <StandaloneTest testKey="tapping" Component={TappingTest} />
}
