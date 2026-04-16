import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart } from 'lucide-react';
import { generateQuestion, formatPoly, type Question } from './lib/gameLogic';
import { MathRenderer } from './components/MathRenderer';
import { Keypad } from './components/Keypad';
import { cn } from './lib/utils';

const ASSETS = {
    NORMAL: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf0.png",
    HIT: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf1.png",
    ATTACK: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf2.png",
    DEFEAT: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf3.png",
    WIN_MISS: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf4.png",
    WIN_PERFECT: "https://cdn.jsdelivr.net/gh/kinoshitatomofumi62/my-assets@main/aaf5.png"
};

const GAME_STATE = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
};

const MONSTER_STATE = {
    NORMAL: 'NORMAL',
    HIT: 'HIT',
    ATTACK: 'ATTACK',
    DEFEAT: 'DEFEAT'
};

export default function App() {
    const [gameState, setGameState] = useState(GAME_STATE.MENU);
    const [stage, setStage] = useState(1);
    const [questionCount, setQuestionCount] = useState(0);
    const [hp, setHp] = useState(3);
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [inputs, setInputs] = useState(['', '', '', '']); 
    const [activeInputIndex, setActiveInputIndex] = useState(1);
    const [timeLeft, setTimeLeft] = useState(30);
    const [monsterState, setMonsterState] = useState(MONSTER_STATE.NORMAL);
    const [isPerfect, setIsPerfect] = useState(true);
    const [shake, setShake] = useState(false);
    const [mistakes, setMistakes] = useState<any[]>([]);
    const [feedback, setFeedback] = useState<{type: 'CORRECT' | 'WRONG', text: string} | null>(null);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);

    // Timer Logic
    useEffect(() => {
        let timer: ReturnType<typeof setInterval>;
        if (gameState === GAME_STATE.PLAYING && timeLeft > 0 && monsterState !== MONSTER_STATE.HIT) {
            timer = setInterval(() => {
                setTimeLeft(prev => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && gameState === GAME_STATE.PLAYING) {
            handleDamage('TIMEOUT');
        }
        return () => clearInterval(timer);
    }, [timeLeft, gameState, monsterState]);

    const startGame = () => {
        setGameState(GAME_STATE.PLAYING);
        setStage(1);
        setQuestionCount(0);
        setHp(3);
        setIsPerfect(true);
        setMistakes([]);
        setScore(0);
        setCombo(0);
        nextQuestion(1, 0);
    };

    const nextQuestion = (currentStage: number, currentCount: number) => {
        const q = generateQuestion(currentStage, currentCount);
        setCurrentQuestion(q);
        setInputs(['', '', '', '']);
        setActiveInputIndex(1);
        setTimeLeft((currentStage === 2 || (currentStage === 1 && currentCount === 4)) ? 60 : 30);
        setMonsterState(MONSTER_STATE.NORMAL);
    };

    const handleDamage = (reason = 'WRONG') => {
        if (currentQuestion) {
            setMistakes(prev => [...prev, { 
                latex: currentQuestion.latex,
                ans: currentQuestion.answers,
                userAns: [...inputs],
                reason: reason
            }]);
        }

        setCombo(0);
        setFeedback({ type: 'WRONG', text: reason === 'TIMEOUT' ? 'TIME UP!' : 'MISS!' });
        
        setHp(prev => {
            const newHp = prev - 1;
            setShake(true);
            setTimeout(() => setShake(false), 400);
            setTimeout(() => setFeedback(null), 800);
            
            if (newHp <= 0) {
                setGameState(GAME_STATE.GAME_OVER);
                setMonsterState(MONSTER_STATE.ATTACK);
            } else {
                setIsPerfect(false);
                setMonsterState(MONSTER_STATE.ATTACK);
                setTimeout(() => {
                    nextQuestion(stage, questionCount);
                }, 1000);
            }
            return newHp;
        });
    };

    const checkAnswer = () => {
        if (!currentQuestion || gameState !== GAME_STATE.PLAYING) return;
        
        const userAns1 = formatPoly(inputs[0], inputs[1]);
        const userAns2 = formatPoly(inputs[2], inputs[3]);
        const correctAns = currentQuestion.answers;

        const normalize = (str: string) => str.replace(/\s/g, '').replace(/\+\-/g, '-');
        
        const u1 = normalize(userAns1);
        const u2 = normalize(userAns2);
        const c1 = normalize(correctAns[0]);
        const c2 = normalize(correctAns[1]);

        const isCorrect = 
            (u1 === c1 && u2 === c2) ||
            (u1 === c2 && u2 === c1);

        if (isCorrect) {
            handleCorrect();
        } else {
            handleDamage('WRONG');
        }
    };

    const handleCorrect = () => {
        setMonsterState(MONSTER_STATE.HIT);
        
        const baseScore = 500;
        const timeBonus = timeLeft * 10;
        const comboMultiplier = 1 + (combo * 0.2);
        const points = Math.floor((baseScore + timeBonus) * comboMultiplier);
        
        setScore(prev => prev + points);
        setCombo(prev => prev + 1);

        setFeedback({ type: 'CORRECT', text: `+${points}` });
        setTimeout(() => setFeedback(null), 800);
        
        setTimeout(() => {
            let nextCount = questionCount + 1;
            let nextStage = stage;
            
            if (nextCount >= 5) {
                nextStage = stage + 1;
                nextCount = 0;
            }

            if (nextStage > 2) {
                setGameState(GAME_STATE.VICTORY);
                setMonsterState(MONSTER_STATE.DEFEAT);
            } else {
                setStage(nextStage);
                setQuestionCount(nextCount);
                nextQuestion(nextStage, nextCount);
            }
        }, 1000);
    };

    const handleInput = (char: string) => {
        if (gameState !== GAME_STATE.PLAYING) return;
        
        setInputs(prev => {
            const newInputs = [...prev];
            let currentVal = newInputs[activeInputIndex];
            
            if (activeInputIndex === 1 || activeInputIndex === 3) {
                if (/[0-9]/.test(char) && currentVal === '') {
                    currentVal = '+' + char;
                }
                else if (['+', '-'].includes(char)) {
                    if (currentVal === '' || currentVal === '+' || currentVal === '-') {
                        currentVal = char;
                    } else {
                        return prev; 
                    }
                }
                else {
                    if (currentVal.length < 5) currentVal += char;
                }
            } 
            else {
                if (/[0-9]/.test(char)) {
                    if (currentVal.length < 3) currentVal += char;
                }
            }
            
            newInputs[activeInputIndex] = currentVal;
            return newInputs;
        });
    };

    const handleDelete = () => {
        setInputs(prev => {
            const newInputs = [...prev];
            if (newInputs[activeInputIndex].length > 0) {
                newInputs[activeInputIndex] = newInputs[activeInputIndex].slice(0, -1);
            }
            return newInputs;
        });
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (gameState !== GAME_STATE.PLAYING) return;

            const key = e.key;
            
            if (/^[0-9+\-]$/.test(key)) {
                handleInput(key);
            } else if (key === 'Backspace' || key === 'Delete') {
                handleDelete();
            } else if (key === 'Enter') {
                checkAnswer();
            } else if (key === 'ArrowRight' || key === 'Tab') {
                e.preventDefault();
                let nextIndex = activeInputIndex + 1;
                if (stage < 2) {
                    if (activeInputIndex === 1) nextIndex = 3;
                    else if (activeInputIndex === 3) nextIndex = 1;
                } else {
                    if (nextIndex > 3) nextIndex = 0;
                }
                setActiveInputIndex(nextIndex);
            } else if (key === 'ArrowLeft') {
                e.preventDefault();
                let prevIndex = activeInputIndex - 1;
                if (stage < 2) {
                    if (activeInputIndex === 3) prevIndex = 1;
                    else if (activeInputIndex === 1) prevIndex = 3;
                } else {
                    if (prevIndex < 0) prevIndex = 3;
                }
                setActiveInputIndex(prevIndex);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [gameState, activeInputIndex, inputs, stage]);

    const getMonsterImage = () => {
        if (gameState === GAME_STATE.VICTORY) return isPerfect ? ASSETS.WIN_PERFECT : ASSETS.WIN_MISS;
        if (gameState === GAME_STATE.GAME_OVER) return ASSETS.DEFEAT;
        switch (monsterState) {
            case MONSTER_STATE.HIT: return ASSETS.HIT;
            case MONSTER_STATE.ATTACK: return ASSETS.ATTACK;
            case MONSTER_STATE.DEFEAT: return ASSETS.DEFEAT;
            default: return ASSETS.NORMAL;
        }
    };

    return (
        <motion.div 
            animate={shake ? { x: [-10, 10, -10, 10, 0], backgroundColor: '#450a0a' } : { backgroundColor: 'transparent' }}
            transition={{ duration: 0.4 }}
            className="min-h-screen w-full flex flex-col items-center justify-center relative p-4"
        >
            <div className="scanline"></div>
            <div className="crt-overlay"></div>
            
            <AnimatePresence>
                {feedback && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.5, y: 50 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.5, filter: 'blur(10px)' }}
                        className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
                    >
                        <h2 className={cn(
                            "text-5xl md:text-7xl font-bold drop-shadow-[0_0_15px_rgba(0,0,0,1)]",
                            feedback.type === 'CORRECT' ? 'text-yellow-400 neon-text' : 'text-red-500 neon-pink'
                        )}>
                            {feedback.text}
                        </h2>
                    </motion.div>
                )}
            </AnimatePresence>
            
            <div className="relative z-10 w-full max-w-lg flex flex-col items-center justify-between min-h-[90vh]">
                
                {gameState === GAME_STATE.PLAYING && (
                    <div className="w-full flex justify-between items-start mb-4 text-xs md:text-sm neon-text font-bold">
                        <div className="flex flex-col w-1/3">
                            <span className={stage === 2 ? 'text-fuchsia-400' : ''}>STAGE {stage}</span>
                            <span className="text-[10px] text-gray-400">Q {questionCount + 1}/5</span>
                        </div>
                        
                        <div className="flex flex-col items-center w-1/3">
                            <span className="text-yellow-400 text-lg md:text-xl tracking-widest">{score}</span>
                            {combo > 1 && (
                                <motion.span 
                                    key={combo}
                                    initial={{ scale: 1.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="text-[10px] text-cyan-300"
                                >
                                    {combo} COMBO!
                                </motion.span>
                            )}
                        </div>

                        <div className="flex flex-col items-end w-1/3">
                            <div className="flex gap-1 mb-1">
                                {Array.from({length: 3}).map((_, i) => (
                                    <motion.div key={i} animate={i >= hp ? { opacity: 0.3, scale: 0.8 } : { opacity: 1, scale: 1 }}>
                                        <Heart className={cn("w-5 h-5", i < hp ? 'fill-red-500 text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]' : 'text-gray-800')} />
                                    </motion.div>
                                ))}
                            </div>
                            <div className={cn("transition-colors", timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-cyan-400')}>
                                {timeLeft}s
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-center w-full flex-1 min-h-[200px]">
                    <motion.div 
                        animate={
                            monsterState === MONSTER_STATE.HIT ? { scale: 0.9, opacity: 0.6, filter: 'brightness(2)' } :
                            monsterState === MONSTER_STATE.ATTACK ? { y: [0, 20, 0], scale: 1.1 } :
                            { scale: 1, opacity: 1, filter: 'brightness(1)' }
                        }
                        className={cn(
                            "relative flex items-center justify-center",
                            (gameState === GAME_STATE.VICTORY || gameState === GAME_STATE.GAME_OVER) 
                            ? 'w-64 h-64 md:w-80 md:h-80' 
                            : 'w-48 h-48 md:w-64 md:h-64'
                        )}
                    >
                        {/* 難易度可視化 (Stage2 以上の時はオーラ) */}
                        {gameState === GAME_STATE.PLAYING && stage >= 2 && (
                            <motion.div 
                                animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.1, 1] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                                className="absolute inset-0 bg-fuchsia-600/20 blur-3xl rounded-full"
                            />
                        )}
                        <img 
                            src={getMonsterImage()} 
                            alt="Monster" 
                            className="w-full h-full object-contain pixelated relative z-10"
                        />
                    </motion.div>
                </div>

                {gameState === GAME_STATE.MENU && (
                    <div className="text-center space-y-8 mt-8 flex-1 flex flex-col justify-end pb-12">
                        <motion.h1 
                            initial={{ y: -50, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            className="text-2xl md:text-4xl neon-text leading-loose tracking-tighter"
                        >
                            FACTORIZE<br/>
                            <span className="text-4xl md:text-5xl text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">SLAYER</span><br/>
                            <span className="text-sm neon-pink tracking-widest mt-2 block">DUAL CORE</span>
                        </motion.h1>
                        <motion.button 
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={startGame}
                            className="px-8 py-4 border-4 border-cyan-500 text-cyan-400 hover:bg-cyan-900 hover:text-white transition-all text-lg shadow-[0_0_15px_rgba(8,145,178,0.5)]"
                        >
                            START GAME
                        </motion.button>
                    </div>
                )}

                {gameState === GAME_STATE.PLAYING && currentQuestion && (
                    <motion.div 
                        initial={{ y: 50, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="w-full flex flex-col items-center pb-4"
                    >
                        <div className="bg-gray-950/80 border-2 border-cyan-500/50 p-2 rounded-lg w-full text-center mb-4 shadow-[0_0_15px_rgba(8,145,178,0.2)]">
                            <MathRenderer latex={currentQuestion.latex} />
                        </div>

                        <div className="flex flex-row items-center justify-center gap-2 w-full mb-4 font-mono text-lg md:text-2xl">
                            {/* Factor 1 */}
                            <div className="flex items-center justify-center bg-gray-900/80 rounded px-2 py-3 border border-gray-700 shadow-inner">
                                <span className="text-gray-500 mx-1">(</span>
                                
                                {stage === 2 && (
                                    <div 
                                        onClick={() => setActiveInputIndex(0)}
                                        className={cn(
                                            "w-12 h-10 border-b-4 flex items-center justify-center cursor-pointer text-white tracking-widest mx-1 relative",
                                            activeInputIndex === 0 ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_10px_rgba(8,145,178,0.3)]' : 'border-gray-700 bg-black/50'
                                        )}
                                    >
                                        {inputs[0] || <span className="text-gray-600">1</span>}
                                        {activeInputIndex === 0 && <motion.span animate={{opacity: [0,1,0]}} transition={{repeat: Infinity, duration: 1}} className="absolute bottom-1 right-1 w-2 h-0.5 bg-cyan-400" />}
                                    </div>
                                )}

                                <span className="text-white mx-1">x</span>

                                <div 
                                    onClick={() => setActiveInputIndex(1)}
                                    className={cn(
                                        "w-16 h-10 border-b-4 flex items-center justify-center cursor-pointer text-white tracking-widest mx-1 relative",
                                        activeInputIndex === 1 ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_10px_rgba(8,145,178,0.3)]' : 'border-gray-700 bg-black/50'
                                    )}
                                >
                                    {inputs[1]}
                                    {activeInputIndex === 1 && <motion.span animate={{opacity: [0,1,0]}} transition={{repeat: Infinity, duration: 1}} className="absolute bottom-1 right-1 w-2 h-0.5 bg-cyan-400" />}
                                </div>

                                <span className="text-gray-500 mx-1">)</span>
                            </div>

                            {/* Factor 2 */}
                            <div className="flex items-center justify-center bg-gray-900/80 rounded px-2 py-3 border border-gray-700 shadow-inner">
                                <span className="text-gray-500 mx-1">(</span>
                                
                                {stage === 2 && (
                                    <div 
                                        onClick={() => setActiveInputIndex(2)}
                                        className={cn(
                                            "w-12 h-10 border-b-4 flex items-center justify-center cursor-pointer text-white tracking-widest mx-1 relative",
                                            activeInputIndex === 2 ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_10px_rgba(8,145,178,0.3)]' : 'border-gray-700 bg-black/50'
                                        )}
                                    >
                                        {inputs[2] || <span className="text-gray-600">1</span>}
                                        {activeInputIndex === 2 && <motion.span animate={{opacity: [0,1,0]}} transition={{repeat: Infinity, duration: 1}} className="absolute bottom-1 right-1 w-2 h-0.5 bg-cyan-400" />}
                                    </div>
                                )}

                                <span className="text-white mx-1">x</span>

                                <div 
                                    onClick={() => setActiveInputIndex(3)}
                                    className={cn(
                                        "w-16 h-10 border-b-4 flex items-center justify-center cursor-pointer text-white tracking-widest mx-1 relative",
                                        activeInputIndex === 3 ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_10px_rgba(8,145,178,0.3)]' : 'border-gray-700 bg-black/50'
                                    )}
                                >
                                    {inputs[3]}
                                    {activeInputIndex === 3 && <motion.span animate={{opacity: [0,1,0]}} transition={{repeat: Infinity, duration: 1}} className="absolute bottom-1 right-1 w-2 h-0.5 bg-cyan-400" />}
                                </div>

                                <span className="text-gray-500 mx-1">)</span>
                            </div>
                        </div>

                        <Keypad 
                            onInput={handleInput} 
                            onDelete={handleDelete} 
                            onEnter={checkAnswer} 
                        />
                    </motion.div>
                )}

                {gameState === GAME_STATE.GAME_OVER && (
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-center space-y-6 bg-black/90 p-8 rounded border-2 border-red-900 shadow-[0_0_30px_rgba(153,27,27,0.5)] z-20 w-full"
                    >
                        <h2 className="text-3xl text-red-500 font-bold animate-pulse drop-shadow-[0_0_10px_rgba(239,68,68,1)]">GAME OVER</h2>
                        <div className="text-gray-300 text-sm">
                            <p className="text-2xl text-yellow-400 mb-2 font-bold drop-shadow-[0_0_5px_rgba(250,204,21,0.8)]">SCORE: {score}</p>
                            <p>DIED AT STAGE {stage}</p>
                        </div>

                        {mistakes.length > 0 && (
                            <div className="w-full text-left bg-gray-900/80 p-4 rounded border border-red-900/50 mt-4">
                                <h3 className="text-red-400 text-xs mb-2 border-b border-red-900/50 pb-1">MISTAKES</h3>
                                <div className="space-y-3 max-h-40 overflow-y-auto pr-2">
                                    {mistakes.map((m, i) => (
                                        <div key={i} className="text-[10px] sm:text-xs border-b border-gray-800 pb-2">
                                            <div className="mb-1 flex items-center gap-2">
                                                <MathRenderer latex={m.latex} className="!text-sm lg:!text-base !tracking-normal !min-h-0 py-0" />
                                            </div>
                                            <div className="text-yellow-400 pl-2">
                                                Ans: ({m.ans[0]})({m.ans[1]})
                                            </div>
                                            <div className="text-gray-500 pl-2 mt-1">
                                                You: ({formatPoly(m.userAns[0], m.userAns[1])})({formatPoly(m.userAns[2], m.userAns[3])})
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={() => setGameState(GAME_STATE.MENU)}
                            className="px-6 py-3 mt-4 border-2 border-gray-500 hover:bg-gray-800 text-white w-full transition-colors"
                        >
                            RETURN TO MENU
                        </button>
                    </motion.div>
                )}

                {gameState === GAME_STATE.VICTORY && (
                    <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-center space-y-6 bg-black/90 p-8 rounded border-2 border-cyan-900 shadow-[0_0_30px_rgba(8,145,178,0.5)] z-20 w-full"
                    >
                        <h2 className="text-2xl neon-pink font-bold animate-bounce">MISSION COMPLETE</h2>
                        {isPerfect ? (
                            <div className="text-yellow-400 space-y-4">
                                <p className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-200 animate-pulse drop-shadow-[0_0_10px_rgba(234,179,8,0.8)]">
                                    PERFECT CLEAR!
                                </p>
                                <p className="text-3xl font-bold text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]">SCORE: {score}</p>
                                <p className="text-sm text-cyan-300 tracking-widest font-bold">YOU ARE A MATH LEGEND</p>
                            </div>
                        ) : (
                            <div className="text-cyan-400 space-y-3">
                                <p className="text-2xl font-bold text-yellow-400">SCORE: {score}</p>
                                <p className="text-lg">TARGET ELIMINATED</p>
                            </div>
                        )}

                        {mistakes.length > 0 && (
                            <div className="w-full text-left bg-gray-900/80 p-4 rounded border border-cyan-900/50 mt-4">
                                <h3 className="text-cyan-400 text-xs mb-2 border-b border-cyan-900/50 pb-1">REVIEW</h3>
                                <div className="space-y-3 max-h-40 overflow-y-auto pr-2">
                                    {mistakes.map((m, i) => (
                                        <div key={i} className="text-[10px] sm:text-xs border-b border-gray-800 pb-2">
                                            <div className="mb-1 flex items-center gap-2">
                                                <MathRenderer latex={m.latex} className="!text-sm lg:!text-base !tracking-normal !min-h-0 py-0" />
                                            </div>
                                            <div className="text-yellow-400 pl-2">
                                                Ans: ({m.ans[0]})({m.ans[1]})
                                            </div>
                                            <div className="text-gray-500 pl-2 mt-1">
                                                You: ({formatPoly(m.userAns[0], m.userAns[1])})({formatPoly(m.userAns[2], m.userAns[3])})
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <button 
                            onClick={() => setGameState(GAME_STATE.MENU)}
                            className="px-6 py-3 border-2 border-cyan-500 hover:bg-cyan-900 text-white w-full mt-6 shadow-[0_0_10px_rgba(8,145,178,0.5)] transition-colors"
                        >
                            PLAY AGAIN
                        </button>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
}
