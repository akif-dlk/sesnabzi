import SurveyTest from '../../components/tests/SurveyTest'
import StandaloneTest from './StandaloneTest'

export default function SurveyTestPage() {
  return <StandaloneTest testKey="survey" Component={SurveyTest} />
}
