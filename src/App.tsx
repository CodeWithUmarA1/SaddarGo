import { useCallback, useState } from 'react';
import { DemoMarketplace } from './screens/DemoMarketplace';
import { SplashScreen } from './screens/SplashScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

type AppScreen = 'splash' | 'welcome' | 'shell';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [splashRunId, setSplashRunId] = useState(0);
  const [homeResetSignal, setHomeResetSignal] = useState(0);

  const handleSplashComplete = useCallback(() => {
    setScreen((prev) => (prev === 'splash' ? 'welcome' : prev));
  }, []);

  const handleReplaySplash = useCallback(() => {
    setSplashRunId((n) => n + 1);
    setScreen('splash');
  }, []);

  const handleGetStarted = useCallback(() => {
    setHomeResetSignal((n) => n + 1);
    setScreen('shell');
  }, []);

  const handleBackToWelcome = useCallback(() => {
    setScreen('welcome');
  }, []);

  return (
    <div className="sg-viewport">
      <div className="sg-device-shell">
        <SplashScreen
          key={splashRunId}
          active={screen === 'splash'}
          onComplete={handleSplashComplete}
        />

        <WelcomeScreen
          visibility={
            screen === 'welcome'
              ? 'active'
              : screen === 'shell'
                ? 'hidden-back'
                : 'hidden-forward'
          }
          onGetStarted={handleGetStarted}
          onReplaySplash={handleReplaySplash}
        />

        <DemoMarketplace
          active={screen === 'shell'}
          resetSignal={homeResetSignal}
          onBackToWelcome={handleBackToWelcome}
          onReplaySplash={handleReplaySplash}
        />
      </div>
    </div>
  );
}

export default App;

