import React, { useState, useEffect, useRef, useCallback } from 'react';

type GameState = 'idle' | 'running' | 'stopped';

// --- Helper UI Components ---

const Fireworks: React.FC = () => {
    // Create an array to map over for multiple firework bursts
    const bursts = [
        { top: '15%', left: '10%', delay: 0 },
        { top: '30%', left: '85%', delay: 0.4 },
        { top: '50%', left: '50%', delay: 0.8 },
        { top: '70%', left: '25%', delay: 1.2 },
        { top: '85%', left: '70%', delay: 1.5 },
    ];
    return (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-0">
            {bursts.map((burst, i) => (
                <div key={i} className="firework" style={{ top: burst.top, left: burst.left, animationDelay: `${burst.delay}s` }}>
                    {/* Create multiple particles for each burst */}
                    {Array.from({ length: 12 }).map((_, j) => (
                        <div
                            key={j}
                            className="particle"
                            style={{ '--angle': `${j * 30}deg` } as React.CSSProperties}
                        ></div>
                    ))}
                </div>
            ))}
        </div>
    );
};

interface TimerDisplayProps {
  time: number;
}

const TimerDisplay: React.FC<TimerDisplayProps> = ({ time }) => (
  <div className="relative flex items-center justify-center w-64 h-64 md:w-80 md:h-80 rounded-full bg-slate-800/50 border-4 border-cyan-500/30 shadow-2xl shadow-cyan-500/20">
    <div className="absolute inset-0 rounded-full border-t-4 border-cyan-400 animate-spin" style={{ animationDuration: '2s' }}></div>
    <span className="font-mono text-7xl md:text-8xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-cyan-300 to-blue-500 z-10">
      {time.toString().padStart(2, '0')}
    </span>
    <span className="absolute bottom-24 md:bottom-28 text-sm text-cyan-400/70 font-semibold z-10">SECONDS</span>
  </div>
);

interface ControlsProps {
  gameState: GameState;
  onStart: () => void;
  onStop: () => void;
}

const Controls: React.FC<ControlsProps> = ({ gameState, onStart, onStop }) => (
  <div className="flex space-x-4 mt-8 h-16"> {/* Set fixed height to prevent layout shift */}
    {gameState === 'idle' && (
      <button
        onClick={onStart}
        className="w-48 px-8 py-4 bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold rounded-lg shadow-lg hover:shadow-green-500/50 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-green-300"
      >
        Start
      </button>
    )}
    {gameState === 'running' && (
      <button
        onClick={onStop}
        className="w-48 px-8 py-4 bg-gradient-to-r from-red-500 to-orange-500 text-white font-bold rounded-lg shadow-lg hover:shadow-red-500/50 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-300"
      >
        Stop
      </button>
    )}
    {/* The 'stopped' state button is now handled by ResultDisplay */}
  </div>
);

interface SpeedSliderProps {
  speed: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled: boolean;
}

const SpeedSlider: React.FC<SpeedSliderProps> = ({ speed, onChange, disabled }) => (
  <div className="w-full max-w-sm mt-8">
    <label htmlFor="speed" className="block text-center text-sm font-medium text-slate-300 mb-2">
      Adjust Speed
    </label>
    <input
      id="speed"
      type="range"
      min="1"
      max="25"
      value={speed}
      onChange={onChange}
      disabled={disabled}
      className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed thumb:bg-cyan-500"
      style={{
        '--thumb-color': '#06b6d4',
      } as React.CSSProperties}
    />
     <style>{`
        input[type=range]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 20px;
            height: 20px;
            background: var(--thumb-color);
            border-radius: 50%;
            cursor: pointer;
            border: 2px solid white;
        }
        input[type=range]::-moz-range-thumb {
            width: 20px;
            height: 20px;
            background: var(--thumb-color);
            border-radius: 50%;
            cursor: pointer;
            border: 2px solid white;
        }
        input[type=range]:disabled::-webkit-slider-thumb {
            background: #64748b;
        }
        input[type=range]:disabled::-moz-range-thumb {
            background: #64748b;
        }
        /* Fireworks Animation */
        .firework {
            position: absolute;
            width: 1px;
            height: 1px;
            opacity: 0;
            animation: burst-visibility 2s ease-in-out forwards;
        }
        .particle {
            position: absolute;
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: hsl(var(--hue, 0), 100%, 50%);
            animation:
                explode 1s ease-out forwards,
                colorize 1s linear forwards;
            transform-origin: center;
            top: 0;
            left: 0;
        }
        @keyframes burst-visibility {
            0% { opacity: 0; }
            5% { opacity: 1; }
            100% { opacity: 0; }
        }
        @keyframes explode {
            0% {
                transform: rotate(var(--angle)) translateY(0) scale(1);
                opacity: 1;
            }
            100% {
                transform: rotate(var(--angle)) translateY(100px) scale(0);
                opacity: 0;
            }
        }
        @keyframes colorize {
            0% { background: hsl(45, 100%, 50%); }
            50% { background: hsl(180, 100%, 50%); }
            100% { background: hsl(300, 100%, 50%); }
        }
    `}</style>
    <div className="flex justify-between text-xs text-slate-400 mt-1">
      <span>Slow</span>
      <span>Lightspeed</span>
    </div>
  </div>
);

interface ResultDisplayProps {
    result: { message: string; success: boolean } | null;
    stoppedTime: number | null;
    targetTime: number;
    onReset: () => void;
}

const ResultDisplay: React.FC<ResultDisplayProps> = ({ result, stoppedTime, targetTime, onReset }) => {
    if (!result) return null;

    const Icon = result.success ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    );

    const diff = stoppedTime !== null ? Math.abs(stoppedTime - targetTime) : 0;
    const diffText = diff === 1 ? '1 second' : `${diff} seconds`;
    const buttonText = result.success ? 'Play Again' : 'Ulangi';
    const buttonClass = result.success
      ? "bg-gradient-to-r from-blue-500 to-cyan-500 hover:shadow-blue-500/50 focus:ring-blue-300"
      : "bg-gradient-to-r from-red-500 to-orange-500 hover:shadow-red-500/50 focus:ring-red-300";


    return (
        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-20 text-center p-4 animate-fade-in">
            {result.success && <Fireworks />}
            <div className="relative z-10 transform scale-100 transition-transform duration-500">
                {Icon}
                <h2 className={`text-4xl font-bold mt-4 ${result.success ? 'text-green-300' : 'text-red-300'}`}>
                    {result.message}
                </h2>
                <p className="text-slate-300 mt-2 text-lg">
                  You stopped at <span className="font-bold text-white">{stoppedTime}</span>. The target was <span className="font-bold text-cyan-400">{targetTime}</span>.
                </p>
                {!result.success && stoppedTime !== null && (
                    <p className="text-slate-400 mt-1">You were off by {diffText}.</p>
                )}
                <button
                    onClick={onReset}
                    className={`w-48 px-8 py-4 mt-8 text-white font-bold rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 ${buttonClass}`}
                >
                    {buttonText}
                </button>
            </div>
        </div>
    );
};


// --- Main App Component ---

export default function App() {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [stoppedTime, setStoppedTime] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number>(3); // Slider value from 1 to 25
  const [targetTime, setTargetTime] = useState<number>(43);
  const [result, setResult] = useState<{ message: string; success: boolean } | null>(null);
  const intervalRef = useRef<number | null>(null);

  // Replaced linear speed calculation with an exponential curve for a true challenge.
  // The delay decreases dramatically at higher speeds, making it much harder.
  const intervalDelay = 1000 / Math.pow(1.22, speed - 1);

  useEffect(() => {
    if (gameState === 'running') {
      intervalRef.current = window.setInterval(() => {
        setCurrentTime(prevTime => (prevTime + 1) % 60);
      }, intervalDelay);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [gameState, intervalDelay]);

  const handleStart = useCallback(() => {
    setCurrentTime(0);
    setResult(null);
    setStoppedTime(null);
    setGameState('running');
  }, []);

  const handleStop = useCallback(() => {
    setGameState('stopped');
    setStoppedTime(currentTime);
    if (currentTime === targetTime) {
      setResult({ message: 'Selamat atas kemenangan Anda!', success: true });
    } else {
      setResult({ message: 'So Close!', success: false });
    }
  }, [currentTime, targetTime]);

  const handleReset = useCallback(() => {
    setGameState('idle');
    setCurrentTime(0);
    setResult(null);
    setStoppedTime(null);
  }, []);

  const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSpeed(Number(e.target.value));
  };
  
  const handleTargetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Ensure the input is not empty and parse it, then clamp between 0 and 59
    const value = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
    setTargetTime(Math.max(0, Math.min(59, value)));
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-900 to-black overflow-hidden">
      <div className="relative w-full max-w-md bg-slate-800/30 rounded-2xl shadow-2xl p-6 md:p-10 border border-slate-700/50 flex flex-col items-center">
        <ResultDisplay result={result} stoppedTime={stoppedTime} targetTime={targetTime} onReset={handleReset} />

        <header className="text-center mb-6">
          <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-200 to-slate-400">Stop Time Machine Challenge</h1>
          <p className="text-slate-400 mt-2 flex items-center justify-center space-x-2">
            <span>Stop the clock at</span>
            <input
                type="number"
                value={targetTime}
                onChange={handleTargetChange}
                disabled={gameState !== 'idle'}
                className="bg-slate-800 border border-slate-600 rounded-md px-2 py-1 text-cyan-400 font-bold w-20 text-center focus:ring-2 focus:ring-cyan-500 focus:outline-none disabled:opacity-50 appearance-none m-0 [-moz-appearance:textfield]"
                aria-label="Set custom target time"
                min="0"
                max="59"
            />
            <span>seconds!</span>
          </p>
        </header>

        <main className="flex flex-col items-center">
          <TimerDisplay time={currentTime} />
          <Controls gameState={gameState} onStart={handleStart} onStop={handleStop} />
          <SpeedSlider speed={speed} onChange={handleSpeedChange} disabled={gameState === 'running'} />
        </main>
      </div>
      <footer className="text-center mt-8 text-slate-500 text-sm">
        <p>Built with React & Tailwind CSS</p>
      </footer>
    </div>
  );
};
