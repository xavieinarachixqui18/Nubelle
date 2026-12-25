import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eraser, HelpCircle, Palette, Calculator, RotateCcw, Sparkles, X } from 'lucide-react';
import { ClassSubject } from '../three/schoolMapData';
import { retroAudio, triggerAndroidHaptic } from '../utils/retroAudio';

interface ClassroomMinigamesModalProps {
  isOpen: boolean;
  subject: ClassSubject | null;
  roomName: string;
  onPass: () => void;
  onFail?: () => void;
  onMinimize: () => void;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  volume: number;
}

interface MathQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

function generateMathQuestions(): MathQuestion[] {
  const qs: MathQuestion[] = [];
  const ops = ['+', '-', '×', '÷'] as const;

  for (let i = 0; i < 5; i++) {
    const op = ops[(i + Math.floor(Math.random() * 4)) % ops.length];
    let a = 0;
    let b = 0;
    let answer = 0;
    let prompt = '';

    if (op === '+') {
      a = 4 + Math.floor(Math.random() * 22);
      b = 3 + Math.floor(Math.random() * 19);
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
    } else if (op === '-') {
      b = 2 + Math.floor(Math.random() * 14);
      answer = 3 + Math.floor(Math.random() * 18);
      a = b + answer;
      prompt = `${a} - ${b} = ?`;
    } else if (op === '×') {
      a = 2 + Math.floor(Math.random() * 8);
      b = 2 + Math.floor(Math.random() * 8);
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
    } else {
      b = 2 + Math.floor(Math.random() * 7);
      answer = 2 + Math.floor(Math.random() * 9);
      a = b * answer;
      prompt = `${a} ÷ ${b} = ?`;
    }

    const optSet = new Set<number>([answer]);
    while (optSet.size < 4) {
      const delta = (Math.floor(Math.random() * 9) - 4) || 3;
      const cand = Math.max(0, answer + delta);
      optSet.add(cand);
    }
    const options = Array.from(optSet).sort(() => Math.random() - 0.5);
    qs.push({ prompt, answer, options });
  }
  return qs;
}

interface EnglishQuestion {
  prompt: string;
  isYes: boolean;
  hint: string;
}

const ENGLISH_BANK: EnglishQuestion[] = [
  { prompt: '¿"Yellow" es amarillo?', isYes: true, hint: 'Yellow = Amarillo' },
  { prompt: '¿"Red" es azul?', isYes: false, hint: 'Red = Rojo (Blue = Azul)' },
  { prompt: '¿"Dog" es perro?', isYes: true, hint: 'Dog = Perro' },
  { prompt: '¿"Cat" es elefante?', isYes: false, hint: 'Cat = Gato' },
  { prompt: '¿"Apple" es manzana?', isYes: true, hint: 'Apple = Manzana' },
  { prompt: '¿"Sun" es luna?', isYes: false, hint: 'Sun = Sol (Moon = Luna)' },
  { prompt: '¿"Green" es verde?', isYes: true, hint: 'Green = Verde' },
  { prompt: '¿"Book" es libro?', isYes: true, hint: 'Book = Libro' },
  { prompt: '¿"Water" es fuego?', isYes: false, hint: 'Water = Agua' },
  { prompt: '¿"Star" es estrella?', isYes: true, hint: 'Star = Estrella' },
  { prompt: '¿"Pink" es negro?', isYes: false, hint: 'Pink = Rosa' },
  { prompt: '¿"Heart" es corazón?', isYes: true, hint: 'Heart = Corazón' },
];

function generateEnglishQuestions(): EnglishQuestion[] {
  const first = ENGLISH_BANK[0];
  const rest = ENGLISH_BANK.slice(1).sort(() => Math.random() - 0.5).slice(0, 4);
  return [first, ...rest].sort(() => Math.random() - 0.5);
}

type DrawingTemplateId = 'galleta' | 'oso' | 'estrella' | 'kpop';

interface DrawingTemplate {
  id: DrawingTemplateId;
  label: string;
  emoji: string;
  tip: string;
}

const DRAWING_TEMPLATES: DrawingTemplate[] = [
  {
    id: 'galleta',
    label: 'Galleta',
    emoji: '🍪',
    tip: 'Traza el círculo de la galleta y sus chispas.',
  },
  {
    id: 'oso',
    label: 'Oso',
    emoji: '🐻',
    tip: 'Dibuja las orejas, carita, hocico y ojos del osito.',
  },
  {
    id: 'estrella',
    label: 'Estrella',
    emoji: '⭐',
    tip: 'Sigue las 5 puntas de la estrella sin salirte mucho.',
  },
  {
    id: 'kpop',
    label: 'Figura K-Pop',
    emoji: '💖',
    tip: 'Traza el Lightstick K-Pop (corazón idol, corona y mango).',
  },
];

function drawTemplateVector(
  ctx: CanvasRenderingContext2D,
  templateId: DrawingTemplateId,
  size: number,
  strokeStyle: string,
  lineWidth: number,
  dashed = false
) {
  const s = size / 260;
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([7 * s, 6 * s]);
  else ctx.setLineDash([]);

  if (templateId === 'galleta') {
    // Outer cookie circle
    ctx.beginPath();
    ctx.arc(130 * s, 132 * s, 82 * s, 0, Math.PI * 2);
    ctx.stroke();
    // Chocolate chips
    const chips = [
      [100, 102],
      [158, 100],
      [130, 132],
      [98, 162],
      [162, 158],
    ];
    for (const [cx, cy] of chips) {
      ctx.beginPath();
      ctx.arc(cx * s, cy * s, 10 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (templateId === 'oso') {
    // Ears
    ctx.beginPath();
    ctx.arc(72 * s, 72 * s, 26 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(188 * s, 72 * s, 26 * s, 0, Math.PI * 2);
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.arc(130 * s, 142 * s, 72 * s, 0, Math.PI * 2);
    ctx.stroke();
    // Snout
    ctx.beginPath();
    ctx.ellipse(130 * s, 160 * s, 28 * s, 21 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Eyes
    ctx.beginPath();
    ctx.arc(104 * s, 126 * s, 7 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(156 * s, 126 * s, 7 * s, 0, Math.PI * 2);
    ctx.stroke();
  } else if (templateId === 'estrella') {
    const cx = 130 * s;
    const cy = 134 * s;
    const outerR = 92 * s;
    const innerR = 40 * s;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  } else {
    // K-Pop Idol Lightstick / Heart Crown
    ctx.beginPath();
    ctx.moveTo(130 * s, 152 * s);
    ctx.bezierCurveTo(64 * s, 114 * s, 68 * s, 54 * s, 108 * s, 60 * s);
    ctx.bezierCurveTo(122 * s, 62 * s, 130 * s, 76 * s, 130 * s, 76 * s);
    ctx.bezierCurveTo(130 * s, 76 * s, 138 * s, 62 * s, 152 * s, 60 * s);
    ctx.bezierCurveTo(192 * s, 54 * s, 196 * s, 114 * s, 130 * s, 152 * s);
    ctx.stroke();

    // Small idol crown on top
    ctx.beginPath();
    ctx.moveTo(100 * s, 52 * s);
    ctx.lineTo(112 * s, 32 * s);
    ctx.lineTo(130 * s, 46 * s);
    ctx.lineTo(148 * s, 32 * s);
    ctx.lineTo(160 * s, 52 * s);
    ctx.stroke();

    // Lightstick handle
    ctx.beginPath();
    ctx.moveTo(118 * s, 146 * s);
    ctx.lineTo(118 * s, 224 * s);
    ctx.lineTo(142 * s, 224 * s);
    ctx.lineTo(142 * s, 146 * s);
    ctx.stroke();
  }

  ctx.restore();
}

function evaluateDrawingSimilarity(
  userCanvas: HTMLCanvasElement,
  templateId: DrawingTemplateId
): { similarity: number; userPixels: number } {
  const N = 72;
  const refC = document.createElement('canvas');
  refC.width = N;
  refC.height = N;
  const refCtx = refC.getContext('2d')!;
  drawTemplateVector(refCtx, templateId, N, '#000000', 14, false);

  const usrC = document.createElement('canvas');
  usrC.width = N;
  usrC.height = N;
  const usrCtx = usrC.getContext('2d')!;
  usrCtx.drawImage(userCanvas, 0, 0, N, N);

  const refData = refCtx.getImageData(0, 0, N, N).data;
  const usrData = usrCtx.getImageData(0, 0, N, N).data;

  const refMask = new Uint8Array(N * N);
  const usrMask = new Uint8Array(N * N);
  let totalRef = 0;
  let totalUsr = 0;

  for (let i = 0; i < N * N; i++) {
    if (refData[i * 4 + 3] > 60) {
      refMask[i] = 1;
      totalRef++;
    }
    if (usrData[i * 4 + 3] > 40) {
      usrMask[i] = 1;
      totalUsr++;
    }
  }

  if (totalUsr < 14 || totalRef === 0) {
    return { similarity: 0, userPixels: totalUsr };
  }

  const dilate = (src: Uint8Array, radius: number): Uint8Array => {
    const out = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if (!src[y * N + x]) continue;
        for (let dy = -radius; dy <= radius; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= N) continue;
          for (let dx = -radius; dx <= radius; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= N) continue;
            if (dx * dx + dy * dy <= radius * radius + 1) {
              out[ny * N + nx] = 1;
            }
          }
        }
      }
    }
    return out;
  };

  const nearRef = dilate(refMask, 3);
  const nearUsr = dilate(usrMask, 3);

  let coveredRef = 0;
  for (let i = 0; i < N * N; i++) {
    if (refMask[i] && nearUsr[i]) coveredRef++;
  }

  let matchedUsr = 0;
  for (let i = 0; i < N * N; i++) {
    if (usrMask[i] && nearRef[i]) matchedUsr++;
  }

  const coverage = coveredRef / totalRef;
  const precision = matchedUsr / totalUsr;
  const score = Math.round(Math.min(1, coverage * 0.6 + precision * 0.4) * 100);
  return { similarity: score, userPixels: totalUsr };
}

export const ClassroomMinigamesModal: React.FC<ClassroomMinigamesModalProps> = ({
  isOpen,
  subject,
  roomName,
  onPass,
  onFail,
  onMinimize,
  sfxEnabled,
  hapticsEnabled,
  volume,
}) => {
  // Math state
  const [mathQs, setMathQs] = useState<MathQuestion[]>(() => generateMathQuestions());
  const [mathIdx, setMathIdx] = useState(0);
  const [mathCorrect, setMathCorrect] = useState(0);
  const [mathSelected, setMathSelected] = useState<number | null>(null);
  const [mathDone, setMathDone] = useState(false);

  // English state
  const [engQs, setEngQs] = useState<EnglishQuestion[]>(() => generateEnglishQuestions());
  const [engIdx, setEngIdx] = useState(0);
  const [engCorrect, setEngCorrect] = useState(0);
  const [engFeedback, setEngFeedback] = useState<string | null>(null);
  const [engDone, setEngDone] = useState(false);

  // Drawing state
  const [templateIdx, setTemplateIdx] = useState(0);
  const [drawScore, setDrawScore] = useState<number | null>(null);
  const [drawResultMsg, setDrawResultMsg] = useState<string | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const guideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const activeTemplate = useMemo(
    () => DRAWING_TEMPLATES[templateIdx % DRAWING_TEMPLATES.length],
    [templateIdx]
  );

  const clearDrawingCanvas = useCallback(() => {
    const cvs = drawCanvasRef.current;
    if (cvs) {
      const ctx = cvs.getContext('2d');
      ctx?.clearRect(0, 0, cvs.width, cvs.height);
    }
    setStrokeCount(0);
    setDrawScore(null);
    setDrawResultMsg(null);
  }, []);

  // Reset minigame state whenever opened with a new subject
  useEffect(() => {
    if (!isOpen || !subject) return;
    if (subject === 'math') {
      setMathQs(generateMathQuestions());
      setMathIdx(0);
      setMathCorrect(0);
      setMathSelected(null);
      setMathDone(false);
    } else if (subject === 'english') {
      setEngQs(generateEnglishQuestions());
      setEngIdx(0);
      setEngCorrect(0);
      setEngFeedback(null);
      setEngDone(false);
    } else if (subject === 'drawing') {
      const nextTpl = Math.floor(Math.random() * DRAWING_TEMPLATES.length);
      setTemplateIdx(nextTpl);
      setStrokeCount(0);
      setDrawScore(null);
      setDrawResultMsg(null);
    }
  }, [isOpen, subject]);

  // Render guide template whenever drawing template changes
  useEffect(() => {
    if (!isOpen || subject !== 'drawing') return;
    const guide = guideCanvasRef.current;
    if (!guide) return;
    const ctx = guide.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, guide.width, guide.height);
    drawTemplateVector(ctx, activeTemplate.id, guide.width, '#d89cc2', 7, true);
    const draw = drawCanvasRef.current;
    if (draw) {
      draw.getContext('2d')?.clearRect(0, 0, draw.width, draw.height);
    }
  }, [isOpen, subject, activeTemplate]);

  if (!isOpen || !subject) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cvs = drawCanvasRef.current!;
    const rect = cvs.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * cvs.width,
      y: ((e.clientY - rect.top) / rect.height) * cvs.height,
    };
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    isDrawingRef.current = true;
    lastPtRef.current = pt;

    const ctx = e.currentTarget.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#c83e82';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    setStrokeCount((c) => c + 1);
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPtRef.current) return;
    const cvs = drawCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = '#c83e82';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handleDrawPointerUp = () => {
    isDrawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleEvaluateDrawing = () => {
    const cvs = drawCanvasRef.current;
    if (!cvs) return;
    const { similarity, userPixels } = evaluateDrawingSimilarity(cvs, activeTemplate.id);
    setDrawScore(similarity);
    if (userPixels < 14) {
      retroAudio.playFail(sfxEnabled, volume);
      setDrawResultMsg('Dibuja sobre las líneas guía primero.');
      return;
    }
    if (similarity > 80) {
      retroAudio.playSuccess(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 24);
      setDrawResultMsg(`¡Excelente! ${similarity}% de similitud. ¡Ya puedes salir!`);
      window.setTimeout(() => {
        onPass();
      }, 850);
    } else {
      retroAudio.playFail(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 18);
      setDrawResultMsg(
        `Obtuviste ${similarity}%. Necesitas más de 80% de similitud para salir.`
      );
      onFail?.();
    }
  };

  const handleSelectMathOption = (val: number) => {
    if (mathSelected !== null || mathDone) return;
    const current = mathQs[mathIdx];
    const isRight = val === current.answer;
    setMathSelected(val);
    const nextCorrect = mathCorrect + (isRight ? 1 : 0);
    if (isRight) {
      retroAudio.playSuccess(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 14);
      setMathCorrect(nextCorrect);
    } else {
      retroAudio.playFail(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 16);
    }

    window.setTimeout(() => {
      if (mathIdx + 1 >= mathQs.length) {
        setMathDone(true);
        if (nextCorrect >= 4) {
          retroAudio.playSuccess(sfxEnabled, volume);
          triggerAndroidHaptic(hapticsEnabled, 24);
        } else {
          retroAudio.playFail(sfxEnabled, volume);
          onFail?.();
        }
      } else {
        setMathIdx((i) => i + 1);
        setMathSelected(null);
      }
    }, 520);
  };

  const handleSelectEnglish = (choiceYes: boolean) => {
    if (engFeedback || engDone) return;
    const current = engQs[engIdx];
    const isRight = choiceYes === current.isYes;
    const nextCorrect = engCorrect + (isRight ? 1 : 0);
    if (isRight) {
      retroAudio.playSuccess(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 14);
      setEngCorrect(nextCorrect);
      setEngFeedback(`¡Correcto! ${current.hint}`);
    } else {
      retroAudio.playFail(sfxEnabled, volume);
      triggerAndroidHaptic(hapticsEnabled, 16);
      setEngFeedback(`Oops: ${current.hint}`);
    }

    window.setTimeout(() => {
      if (engIdx + 1 >= engQs.length) {
        setEngDone(true);
        setEngFeedback(null);
        if (nextCorrect >= 3) {
          retroAudio.playSuccess(sfxEnabled, volume);
          triggerAndroidHaptic(hapticsEnabled, 24);
        } else {
          retroAudio.playFail(sfxEnabled, volume);
          onFail?.();
        }
      } else {
        setEngIdx((i) => i + 1);
        setEngFeedback(null);
      }
    }, 680);
  };

  const subjectBadge =
    subject === 'math'
      ? { title: 'Clase de Matemáticas', icon: <Calculator className="w-4 h-4 text-[#237a47]" />, accent: 'border-[#54b87c] bg-[#e9fff1] text-[#176135]' }
      : subject === 'drawing'
        ? { title: 'Clase de Dibujo', icon: <Palette className="w-4 h-4 text-[#b83784]" />, accent: 'border-[#e68cb0] bg-[#fff0f7] text-[#a32c67]' }
        : { title: 'Clase de Inglés', icon: <HelpCircle className="w-4 h-4 text-[#2366a8]" />, accent: 'border-[#6db2f0] bg-[#eaf5ff] text-[#194c82]' };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#1b2944]/75 p-3 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={subjectBadge.title}
    >
      <div className="w-full max-w-[390px] max-h-[90dvh] flex flex-col bg-[#fff9fc] border-[3px] border-[#e68cb0] shadow-[6px_6px_0_rgba(24,18,38,0.45)] overflow-hidden">
        {/* Pastel Header Bar (sticky while scrolling) */}
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white border-b-2 border-[#f4cde0] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {subjectBadge.icon}
            <div className="min-w-0">
              <p className="font-pixel text-xs text-[#a83b6d] truncate">
                {subjectBadge.title}
              </p>
              <p className="font-body text-[11px] text-[#7a5b78] truncate">{roomName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              retroAudio.playBack(sfxEnabled, volume);
              onMinimize();
            }}
            className="min-h-[38px] px-2.5 bg-[#ffe8f2] text-[#a83b6d] border border-[#e68cb0] font-pixel text-[10px] flex items-center gap-1 shrink-0"
            title="Minimizar prueba (seguirás en el salón hasta aprobar)"
          >
            <X className="w-4 h-4" />
            <span>Cerrar</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {/* MATH MINIGAME */}
        {subject === 'math' && (
          <div className="p-4 space-y-3">
            {!mathDone ? (
              <>
                <div className="flex items-center justify-between text-xs font-pixel text-[#1f6e3f]">
                  <span>Pregunta {mathIdx + 1} / 5</span>
                  <span>Aciertos: {mathCorrect} (Meta: 4/5)</span>
                </div>
                <div className="p-4 bg-[#ecfff3] border-2 border-[#7ad49b] text-center">
                  <p className="font-pixel text-2xl text-[#15522c]">
                    {mathQs[mathIdx].prompt}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {mathQs[mathIdx].options.map((opt) => {
                    const isPicked = mathSelected === opt;
                    const isRight = opt === mathQs[mathIdx].answer;
                    let btnClass =
                      'bg-white hover:bg-[#f2fff7] border-[#8cd9aa] text-[#17522e]';
                    if (mathSelected !== null) {
                      if (isRight) {
                        btnClass = 'bg-[#8ee8ad] border-[#2e9956] text-[#0e4221]';
                      } else if (isPicked) {
                        btnClass = 'bg-[#ffb5c2] border-[#d64560] text-[#6e1324]';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectMathOption(opt)}
                        className={`min-h-[52px] border-2 font-pixel text-lg active:scale-95 transition-transform ${btnClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="space-y-3 text-center py-2">
                <p className="font-pixel text-base text-[#1b5e35]">
                  Resultado: {mathCorrect} / 5
                </p>
                {mathCorrect >= 4 ? (
                  <>
                    <p className="font-body text-sm text-[#2c6642]">
                      ¡Excelente trabajo! Resolviste la clase de matemáticas y ya puedes salir del salón.
                    </p>
                    <button
                      type="button"
                      onClick={onPass}
                      className="w-full min-h-[46px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#2e9956] font-pixel text-xs text-[#0e4221] flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salir del Salón</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="font-body text-sm text-[#8a324b]">
                      Necesitas al menos 4 de 5 aciertos para salir de este salón.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMathQs(generateMathQuestions());
                        setMathIdx(0);
                        setMathCorrect(0);
                        setMathSelected(null);
                        setMathDone(false);
                      }}
                      className="w-full min-h-[46px] bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] font-pixel text-xs text-[#5e4104] flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reintentar Examen</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* DRAWING MINIGAME */}
        {subject === 'drawing' && (
          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-pixel text-xs text-[#a32c67]">
                {activeTemplate.emoji} Dibuja: {activeTemplate.label}
              </span>
              <span className="px-2 py-0.5 bg-[#ffeef6] border border-[#e68cb0] font-pixel text-[11px] text-[#a32c67]">
                {drawScore !== null ? `${drawScore}%` : 'Meta > 80%'}
              </span>
            </div>
            <p className="font-body text-xs text-[#6d456b]">{activeTemplate.tip}</p>

            <div className="relative mx-auto w-[260px] h-[260px] bg-white border-2 border-[#e68cb0] touch-none select-none overflow-hidden">
              <canvas
                ref={guideCanvasRef}
                width={260}
                height={260}
                className="pointer-events-none absolute inset-0 w-full h-full"
              />
              <canvas
                ref={drawCanvasRef}
                width={260}
                height={260}
                onPointerDown={handleDrawPointerDown}
                onPointerMove={handleDrawPointerMove}
                onPointerUp={handleDrawPointerUp}
                onPointerCancel={handleDrawPointerUp}
                className="relative z-10 w-full h-full touch-none cursor-crosshair"
              />
            </div>

            {drawResultMsg && (
              <p
                className={`font-body text-xs text-center font-semibold ${
                  drawScore !== null && drawScore > 80
                    ? 'text-[#1b7a42]'
                    : 'text-[#a83155]'
                }`}
              >
                {drawResultMsg}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearDrawingCanvas}
                className="min-h-[42px] px-3 bg-[#f7edf3] hover:bg-[#eedde7] border-2 border-[#d4a5c1] font-pixel text-[11px] text-[#6e3a59] flex items-center gap-1"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Borrar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTemplateIdx((i) => (i + 1) % DRAWING_TEMPLATES.length);
                  clearDrawingCanvas();
                }}
                className="min-h-[42px] px-2.5 bg-[#eef6ff] hover:bg-[#dcecff] border-2 border-[#8cbbe6] font-pixel text-[11px] text-[#285a8c]"
                title="Cambiar figura aleatoria"
              >
                Otra
              </button>
              <button
                type="button"
                disabled={strokeCount === 0}
                onClick={handleEvaluateDrawing}
                className="flex-1 min-h-[42px] px-3 bg-[#8ee8ad] hover:bg-[#77df9c] disabled:bg-[#ece6ec] disabled:text-[#9c8c9c] border-2 border-[#38a162] disabled:border-[#cbbdcc] font-pixel text-[11px] text-[#114a28] flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Calificar</span>
              </button>
            </div>
          </div>
        )}

        {/* ENGLISH YES/NO MINIGAME */}
        {subject === 'english' && (
          <div className="p-4 space-y-3">
            {!engDone ? (
              <>
                <div className="flex items-center justify-between text-xs font-pixel text-[#1c5691]">
                  <span>Inglés {engIdx + 1} / 5</span>
                  <span>Aciertos: {engCorrect} (Meta: 3/5)</span>
                </div>
                <div className="p-4 bg-[#eef7ff] border-2 border-[#85bef2] text-center min-h-[84px] flex flex-col items-center justify-center gap-1">
                  <p className="font-pixel text-base text-[#133e6b] leading-snug">
                    {engQs[engIdx].prompt}
                  </p>
                  {engFeedback && (
                    <p className="font-body text-xs text-[#2b6299] font-semibold">
                      {engFeedback}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectEnglish(true)}
                    className="min-h-[54px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#2e9956] font-pixel text-base text-[#0e4221] active:scale-95 transition-transform"
                  >
                    YES
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectEnglish(false)}
                    className="min-h-[54px] bg-[#ffb5c2] hover:bg-[#ff9eae] border-2 border-[#d64560] font-pixel text-base text-[#6e1324] active:scale-95 transition-transform"
                  >
                    NO
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3 text-center py-2">
                <p className="font-pixel text-base text-[#1c5691]">
                  Resultado: {engCorrect} / 5
                </p>
                {engCorrect >= 3 ? (
                  <>
                    <p className="font-body text-sm text-[#24598f]">
                      Great job! Aprobaste la clase de inglés y ya puedes salir del salón.
                    </p>
                    <button
                      type="button"
                      onClick={onPass}
                      className="w-full min-h-[46px] bg-[#8ee8ad] hover:bg-[#77df9c] border-2 border-[#2e9956] font-pixel text-xs text-[#0e4221] flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Salir del Salón</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="font-body text-sm text-[#8a324b]">
                      Necesitas al menos 3 de 5 respuestas correctas para salir.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEngQs(generateEnglishQuestions());
                        setEngIdx(0);
                        setEngCorrect(0);
                        setEngFeedback(null);
                        setEngDone(false);
                      }}
                      className="w-full min-h-[46px] bg-[#ffe678] hover:bg-[#ffdf52] border-2 border-[#d49e1c] font-pixel text-xs text-[#5e4104] flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reintentar Inglés</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
