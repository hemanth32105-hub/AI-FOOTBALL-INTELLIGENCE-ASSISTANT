import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MatchProvider } from './context/MatchContext';
import { Layout } from './components/layout/Layout';
import { MatchCentrePage } from './pages/MatchCentrePage';
import { TeamAnalyticsPage } from './pages/TeamAnalyticsPage';
import { TacticalVizPage } from './pages/TacticalVizPage';
import { PlayerAnalyticsPage } from './pages/PlayerAnalyticsPage';
import { MinuteAnalysisPage } from './pages/MinuteAnalysisPage';
import { AIIntelligencePage } from './pages/AIIntelligencePage';
import { MatchReportPage } from './pages/MatchReportPage';

export function App() {
  return (
    <BrowserRouter>
      <MatchProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/match-centre" replace />} />
            <Route path="/match-centre" element={<MatchCentrePage />} />
            <Route path="/team-analytics" element={<TeamAnalyticsPage />} />
            <Route path="/tactical-viz" element={<TacticalVizPage />} />
            <Route path="/tactical" element={<TacticalVizPage />} />
            <Route path="/player-analytics" element={<PlayerAnalyticsPage />} />
            <Route path="/players" element={<PlayerAnalyticsPage />} />
            <Route path="/minute-analysis" element={<MinuteAnalysisPage />} />
            <Route path="/ai-intelligence" element={<AIIntelligencePage />} />
            <Route path="/match-reports" element={<MatchReportPage />} />
            <Route path="/reports" element={<MatchReportPage />} />
            <Route path="*" element={<Navigate to="/match-centre" replace />} />
          </Route>
        </Routes>
      </MatchProvider>
    </BrowserRouter>
  );
}

export default App;
