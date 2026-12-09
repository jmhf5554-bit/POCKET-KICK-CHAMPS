import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { clamp } from '../data/clubs';
import { KeyMomentType, Position } from '../types/game';

export interface PitchOutcome {
  success: boolean; // For attack: goal scored; for defense: prevented goal; for trial: hit/saved
  score: number; // 0..100 quality score
  detail: string;
}

interface PitchCanvasProps {
  mode: KeyMomentType | 'TRIAL_DRILL';
  playerName: string;
  playerPos: Position;
  playerOvr: number;
  opponentOvr: number;
  userColor: string;
  userSecondary: string;
  oppColor: string;
  oppSecondary: string;
  onComplete: (outcome: PitchOutcome) => void;
}

interface Vec2 {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

const W = 360;
const H = 480;
const GOAL_LEFT = 122;
const GOAL_RIGHT = 238;
const TOP_GOAL_Y = 36;
const BOT_GOAL_Y = 444;

export const PitchCanvas: React.FC<PitchCanvasProps> = ({
  mode,
  playerName,
  playerPos,
  playerOvr,
  opponentOvr,
  userColor,
  userSecondary,
  oppColor,
  oppSecondary,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resolvedMode: KeyMomentType =
    mode === 'TRIAL_DRILL'
      ? playerPos === 'GOL'
        ? 'DEFEND_GK'
        : playerPos === 'DEF'
        ? 'DEFEND_TACKLE'
        : 'ATTACK_SHOT'
      : mode;

  const [phaseLabel, setPhaseLabel] = useState<string>(() => {
    if (resolvedMode === 'ATTACK_BUILD') return 'Toque em um companheiro para passar ou avance';
    if (resolvedMode === 'ATTACK_SHOT') return 'Arraste da bola em direção ao gol (faça arco para curva)';
    if (resolvedMode === 'DEFEND_TACKLE') return 'Clique no momento exato que o atacante entrar no círculo!';
    return 'Clique ou deslize na barra do gol para pular na bola!';
  });

  const [finished, setFinished] = useState(false);

  // Mutable simulation state inside ref for 60fps loop
  const simRef = useRef<{
    phase: 'BUILD' | 'PASSING' | 'AIM_SHOT' | 'BALL_FLIGHT' | 'TACKLE_RUN' | 'GK_WINDUP' | 'GK_FLIGHT' | 'DONE';
    ball: Vec2;
    ballVel: Vec2;
    curveAccel: number;
    ballTrail: Vec2[];
    carrier: Vec2;
    teammates: Vec2[];
    defenders: { pos: Vec2; base: Vec2; speed: number }[];
    gkPos: Vec2;
    gkTargetX: number;
    gkDiveProgress: number;
    passTargetIdx: number;
    dragStart: Vec2 | null;
    dragCurrent: Vec2 | null;
    dragPoints: Vec2[];
    // Defense tackle
    oppRunner: Vec2;
    oppTarget: Vec2;
    defPlayer: Vec2;
    tackleRadius: number;
    tackleTriggered: boolean;
    tackleSlideTimer: number;
    // GK defense
    gkWindupTimer: number;
    gkShotTargetX: number;
    gkUserZone: 'LEFT' | 'CENTER' | 'RIGHT' | null;
    gkUserX: number;
    // Net & feedback
    netRipple: number;
    bannerText: string;
    bannerColor: string;
    particles: Particle[];
    outcomeSent: boolean;
    // Trial bonus target corner
    trialTargetX: number | null;
    elapsed: number;
  } | null>(null);

  // Initialize simulation state whenever mode/props change
  useEffect(() => {
    setFinished(false);
    const isAttack = resolvedMode === 'ATTACK_BUILD' || resolvedMode === 'ATTACK_SHOT';
    const randSign = Math.random() < 0.5 ? -1 : 1;

    const initialCarrier: Vec2 =
      resolvedMode === 'ATTACK_BUILD'
        ? { x: 180 + randSign * 22, y: 342 }
        : { x: 180 + (Math.random() - 0.5) * 65, y: 195 + (Math.random() - 0.5) * 28 };

    const teammates: Vec2[] =
      resolvedMode === 'ATTACK_BUILD'
        ? [
            { x: 96, y: 205 },
            { x: 264, y: 188 },
          ]
        : [];

    const defenders =
      resolvedMode === 'ATTACK_BUILD'
        ? [
            { pos: { x: 145, y: 255 }, base: { x: 145, y: 255 }, speed: 0.7 + (opponentOvr / 100) * 0.6 },
            { pos: { x: 222, y: 220 }, base: { x: 222, y: 220 }, speed: 0.7 + (opponentOvr / 100) * 0.6 },
          ]
        : isAttack
        ? [
            { pos: { x: initialCarrier.x - 28, y: 142 }, base: { x: initialCarrier.x - 28, y: 142 }, speed: 0.5 },
            { pos: { x: initialCarrier.x + 28, y: 142 }, base: { x: initialCarrier.x + 28, y: 142 }, speed: 0.5 },
          ]
        : [];

    // Interception radius scales directly with defender OVR
    const tackleRadius = clamp(28 + ((playerOvr - 40) / 59) * 34, 28, 62);

    const shotZones = [GOAL_LEFT + 22, 180, GOAL_RIGHT - 22];
    const gkShotTargetX = shotZones[Math.floor(Math.random() * shotZones.length)];

    simRef.current = {
      phase:
        resolvedMode === 'ATTACK_BUILD'
          ? 'BUILD'
          : resolvedMode === 'ATTACK_SHOT'
          ? 'AIM_SHOT'
          : resolvedMode === 'DEFEND_TACKLE'
          ? 'TACKLE_RUN'
          : 'GK_WINDUP',
      ball: { ...initialCarrier },
      ballVel: { x: 0, y: 0 },
      curveAccel: 0,
      ballTrail: [],
      carrier: { ...initialCarrier },
      teammates,
      defenders,
      gkPos: { x: 180, y: resolvedMode === 'DEFEND_GK' ? BOT_GOAL_Y - 14 : TOP_GOAL_Y + 14 },
      gkTargetX: 180,
      gkDiveProgress: 0,
      passTargetIdx: -1,
      dragStart: null,
      dragCurrent: null,
      dragPoints: [],
      oppRunner: { x: 180 + randSign * 55, y: 110 },
      oppTarget: { x: 180, y: 365 },
      defPlayer: { x: 180, y: 275 },
      tackleRadius,
      tackleTriggered: false,
      tackleSlideTimer: 0,
      gkWindupTimer: 0.95,
      gkShotTargetX,
      gkUserZone: null,
      gkUserX: 180,
      netRipple: 0,
      bannerText: '',
      bannerColor: '#10B981',
      particles: [],
      outcomeSent: false,
      trialTargetX: mode === 'TRIAL_DRILL' && resolvedMode === 'ATTACK_SHOT'
        ? (Math.random() < 0.5 ? GOAL_LEFT + 22 : GOAL_RIGHT - 22)
        : null,
      elapsed: 0,
    };

    if (resolvedMode === 'ATTACK_BUILD') {
      setPhaseLabel('Toque em um companheiro para passar ou avance no espaço livre');
    } else if (resolvedMode === 'ATTACK_SHOT') {
      setPhaseLabel('Arraste da bola em direção ao gol (desenhe um arco para curva)');
    } else if (resolvedMode === 'DEFEND_TACKLE') {
      setPhaseLabel('Clique no momento certo quando o atacante entrar no seu raio!');
    } else {
      setPhaseLabel('Escolha o canto (Esquerda / Centro / Direita) para defender!');
    }
  }, [mode, resolvedMode, playerOvr, opponentOvr]);

  const finishOutcome = (outcome: PitchOutcome, banner: string, color: string) => {
    const sim = simRef.current;
    if (!sim || sim.outcomeSent) return;
    sim.outcomeSent = true;
    sim.phase = 'DONE';
    sim.bannerText = banner;
    sim.bannerColor = color;
    setFinished(true);
    setPhaseLabel(banner);

    setTimeout(() => {
      onComplete(outcome);
    }, 1050);
  };

  // Main animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnParticles = (x: number, y: number, color: string, count = 24) => {
      const sim = simRef.current;
      if (!sim) return;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 4.2;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          life: 1,
          size: 2.5 + Math.random() * 3,
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const sim = simRef.current;
      const canvas = canvasRef.current;
      if (!sim || !canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      sim.elapsed += dt;
      if (sim.netRipple > 0) sim.netRipple = Math.max(0, sim.netRipple - dt * 1.8);

      // Update particles
      sim.particles = sim.particles
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          life: p.life - dt * 1.35,
        }))
        .filter((p) => p.life > 0);

      // Simulation step by phase
      if (sim.phase === 'BUILD') {
        // Gentle defender patrol toward carrier
        sim.defenders.forEach((d, idx) => {
          const tx = idx === 0 ? sim.carrier.x - 18 : sim.carrier.x + 18;
          const ty = d.base.y + Math.sin(sim.elapsed * 2 + idx) * 10;
          d.pos.x += (tx - d.pos.x) * dt * 0.65;
          d.pos.y += (ty - d.pos.y) * dt * 0.65;
        });
      } else if (sim.phase === 'PASSING') {
        const target = sim.teammates[sim.passTargetIdx];
        const dx = target.x - sim.ball.x;
        const dy = target.y - sim.ball.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          sim.ball = { ...target };
          sim.carrier = { ...target };
          sim.phase = 'AIM_SHOT';
          setPhaseLabel('Bola dominada! Arraste em direção ao gol para chutar!');
        } else {
          const passSpd = 380 + playerOvr * 1.8;
          sim.ball.x += (dx / dist) * passSpd * dt;
          sim.ball.y += (dy / dist) * passSpd * dt;
          sim.ballTrail.push({ ...sim.ball });
          if (sim.ballTrail.length > 10) sim.ballTrail.shift();
        }
      } else if (sim.phase === 'BALL_FLIGHT') {
        // Apply curve + velocity
        sim.ballVel.x += sim.curveAccel * dt;
        sim.ball.x += sim.ballVel.x * dt;
        sim.ball.y += sim.ballVel.y * dt;
        sim.ballTrail.push({ ...sim.ball });
        if (sim.ballTrail.length > 14) sim.ballTrail.shift();

        // Opposing GK dives toward predicted shot X (reaction governed by opponentOvr)
        const gkSpeed = 95 + (opponentOvr / 100) * 145;
        const dxGk = sim.gkTargetX - sim.gkPos.x;
        if (Math.abs(dxGk) > 2) {
          sim.gkPos.x += Math.sign(dxGk) * Math.min(Math.abs(dxGk), gkSpeed * dt);
        }

        // Check defender wall block
        for (const d of sim.defenders) {
          if (Math.hypot(sim.ball.x - d.pos.x, sim.ball.y - d.pos.y) < 13) {
            soundEngine.playSave();
            finishOutcome(
              { success: false, score: 25, detail: 'Chute travado pela zaga!' },
              'BLOQUEADO PELA ZAGA!',
              '#F59E0B'
            );
            break;
          }
        }

        // Check GK save
        if (
          !sim.outcomeSent &&
          Math.hypot(sim.ball.x - sim.gkPos.x, sim.ball.y - sim.gkPos.y) < 19
        ) {
          soundEngine.playSave();
          spawnParticles(sim.ball.x, sim.ball.y, '#F8FAFC', 14);
          finishOutcome(
            { success: false, score: 45, detail: 'Grande defesa do goleiro!' },
            'DEFENDEU O GOLEIRO!',
            '#F59E0B'
          );
        }

        // Check goalposts
        if (!sim.outcomeSent && sim.ball.y <= TOP_GOAL_Y + 6 && sim.ball.y >= TOP_GOAL_Y - 8) {
          const hitLeftPost = Math.abs(sim.ball.x - GOAL_LEFT) < 6;
          const hitRightPost = Math.abs(sim.ball.x - GOAL_RIGHT) < 6;
          if (hitLeftPost || hitRightPost) {
            soundEngine.playPost();
            sim.ballVel.y *= -0.5;
            sim.ballVel.x *= -0.6;
            spawnParticles(sim.ball.x, TOP_GOAL_Y, '#FBBF24', 18);
            finishOutcome(
              { success: false, score: 62, detail: 'Explodiu na trave!' },
              'NA TRAVE!!',
              '#F59E0B'
            );
          } else if (sim.ball.x > GOAL_LEFT + 4 && sim.ball.x < GOAL_RIGHT - 4) {
            // GOAL SCORED!
            sim.netRipple = 1;
            soundEngine.playGoalCheer();
            spawnParticles(sim.ball.x, TOP_GOAL_Y, '#F59E0B', 32);
            spawnParticles(sim.ball.x, TOP_GOAL_Y, '#10B981', 20);
            let bonusScore = 82;
            if (sim.trialTargetX !== null && Math.abs(sim.ball.x - sim.trialTargetX) < 28) {
              bonusScore = 98;
            }
            finishOutcome(
              {
                success: true,
                score: bonusScore,
                detail: `${playerName} mandou no fundo das redes!`,
              },
              'GOLAAAÇO!!',
              '#10B981'
            );
          }
        }

        // Out of bounds
        if (
          !sim.outcomeSent &&
          (sim.ball.y < 10 || sim.ball.x < 10 || sim.ball.x > W - 10 || sim.ball.y > H - 10)
        ) {
          soundEngine.playKick(0.4);
          finishOutcome(
            { success: false, score: 20, detail: 'Chute saiu pela linha de fundo!' },
            'PARA FORA!',
            '#EF4444'
          );
        }
      } else if (sim.phase === 'TACKLE_RUN') {
        // Opponent attacker dribbles down toward defense
        const dx = sim.oppTarget.x - sim.oppRunner.x;
        const dy = sim.oppTarget.y - sim.oppRunner.y;
        const dist = Math.hypot(dx, dy);
        const oppSpd = 128 + (opponentOvr / 100) * 65;

        if (!sim.tackleTriggered) {
          if (dist > 4) {
            sim.oppRunner.x += (dx / dist) * oppSpd * dt;
            sim.oppRunner.y += (dy / dist) * oppSpd * dt;
            sim.ball = { x: sim.oppRunner.x, y: sim.oppRunner.y + 10 };
          }
          // Missed opportunity if runner gets past defender
          if (sim.oppRunner.y > sim.defPlayer.y + sim.tackleRadius + 16) {
            const conceded = Math.random() < clamp(0.32 + (opponentOvr - playerOvr) * 0.015, 0.15, 0.72);
            if (conceded) {
              soundEngine.playWhistle('foul');
              finishOutcome(
                { success: false, score: 15, detail: 'Atacante passou livre e marcou!' },
                'GOL ADVERSÁRIO!',
                '#EF4444'
              );
            } else {
              soundEngine.playSave();
              finishOutcome(
                { success: true, score: 52, detail: 'Passou por você, mas o chute foi para fora.' },
                'CHUTE PARA FORA!',
                '#F59E0B'
              );
            }
          }
        } else {
          // Slide animation toward runner
          sim.tackleSlideTimer += dt;
          sim.defPlayer.x += (sim.oppRunner.x - sim.defPlayer.x) * Math.min(1, dt * 14);
          sim.defPlayer.y += (sim.oppRunner.y - sim.defPlayer.y) * Math.min(1, dt * 14);
          if (sim.tackleSlideTimer > 0.28 && !sim.outcomeSent) {
            const tackleDist = Math.hypot(sim.defPlayer.x - sim.oppRunner.x, sim.defPlayer.y - sim.oppRunner.y);
            if (tackleDist <= sim.tackleRadius) {
              soundEngine.playPass();
              spawnParticles(sim.oppRunner.x, sim.oppRunner.y, '#10B981', 18);
              finishOutcome(
                { success: true, score: 94, detail: `${playerName} desarmou com perfeição!` },
                'DESARME PERFEITO!',
                '#10B981'
              );
            } else {
              soundEngine.playWhistle('foul');
              finishOutcome(
                { success: false, score: 25, detail: 'Carrinho no vazio! Adversário aproveitou.' },
                'CARRINHO PERDIDO!',
                '#EF4444'
              );
            }
          }
        }
      } else if (sim.phase === 'GK_WINDUP') {
        sim.gkWindupTimer -= dt;
        // Opponent shooter steps toward ball at (180, 175)
        sim.oppRunner = { x: 180, y: 175 };
        sim.ball = { x: 180, y: 186 };

        if (sim.gkWindupTimer <= 0) {
          soundEngine.playKick(0.85);
          sim.phase = 'GK_FLIGHT';
          const flightDuration = clamp(1.02 - (opponentOvr / 100) * 0.36, 0.58, 1.05);
          sim.ballVel = {
            x: (sim.gkShotTargetX - sim.ball.x) / flightDuration,
            y: (BOT_GOAL_Y - sim.ball.y) / flightDuration,
          };
        }
      } else if (sim.phase === 'GK_FLIGHT') {
        sim.ball.x += sim.ballVel.x * dt;
        sim.ball.y += sim.ballVel.y * dt;
        sim.ballTrail.push({ ...sim.ball });
        if (sim.ballTrail.length > 12) sim.ballTrail.shift();

        // Move GK smoothly to user chosen dive target
        const diveSpeed = 240 + (playerOvr / 100) * 190;
        const dx = sim.gkUserX - sim.gkPos.x;
        if (Math.abs(dx) > 2) {
          sim.gkPos.x += Math.sign(dx) * Math.min(Math.abs(dx), diveSpeed * dt);
        }

        // Check GK glove save (hitbox grows with GK OVR)
        const gloveReach = clamp(18 + ((playerOvr - 40) / 59) * 18, 18, 36);
        if (
          !sim.outcomeSent &&
          sim.ball.y >= BOT_GOAL_Y - 26 &&
          Math.abs(sim.ball.x - sim.gkPos.x) <= gloveReach
        ) {
          soundEngine.playSave();
          spawnParticles(sim.ball.x, sim.ball.y, '#10B981', 22);
          finishOutcome(
            { success: true, score: 95, detail: `Defesaça de ${playerName}!` },
            'DEFESAAA!!',
            '#10B981'
          );
        }

        if (!sim.outcomeSent && sim.ball.y >= BOT_GOAL_Y + 4) {
          sim.netRipple = 1;
          soundEngine.playGoalCheer();
          spawnParticles(sim.ball.x, BOT_GOAL_Y, '#EF4444', 24);
          finishOutcome(
            { success: false, score: 20, detail: 'Sem chances para o goleiro!' },
            'GOL ADVERSÁRIO!',
            '#EF4444'
          );
        }
      }

      // Draw frame
      const ctx = canvas.getContext('2d');
      if (ctx) {
        drawPitchFrame(ctx, sim, resolvedMode, userColor, userSecondary, oppColor, oppSecondary);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [resolvedMode, playerName, playerOvr, opponentOvr, userColor, userSecondary, oppColor, oppSecondary]);

  const toCanvasCoords = (clientX: number, clientY: number): Vec2 => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: W / 2, y: H / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim || sim.outcomeSent) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);

    if (sim.phase === 'TACKLE_RUN') {
      if (!sim.tackleTriggered) {
        sim.tackleTriggered = true;
        soundEngine.playClick();
      }
      return;
    }

    if (sim.phase === 'GK_WINDUP' || sim.phase === 'GK_FLIGHT') {
      if (pt.x < W * 0.37) {
        sim.gkUserZone = 'LEFT';
        sim.gkUserX = GOAL_LEFT + 22;
      } else if (pt.x > W * 0.63) {
        sim.gkUserZone = 'RIGHT';
        sim.gkUserX = GOAL_RIGHT - 22;
      } else {
        sim.gkUserZone = 'CENTER';
        sim.gkUserX = 180;
      }
      soundEngine.playClick();
      return;
    }

    if (sim.phase === 'BUILD') {
      // Check if user tapped a teammate to pass
      for (let i = 0; i < sim.teammates.length; i++) {
        const tm = sim.teammates[i];
        if (Math.hypot(pt.x - tm.x, pt.y - tm.y) < 38) {
          sim.passTargetIdx = i;
          sim.phase = 'PASSING';
          soundEngine.playPass();
          return;
        }
      }

      // Check if user tapped ahead to dribble forward
      if (pt.y < sim.carrier.y - 25 && Math.hypot(pt.x - sim.carrier.x, pt.y - sim.carrier.y) > 30) {
        const dribbleSuccess = Math.random() < clamp(0.65 + (playerOvr - opponentOvr) * 0.015, 0.35, 0.92);
        if (dribbleSuccess) {
          sim.carrier = { x: clamp(pt.x, 60, W - 60), y: clamp(pt.y, 145, 250) };
          sim.ball = { ...sim.carrier };
          sim.phase = 'AIM_SHOT';
          soundEngine.playPass();
          setPhaseLabel('Drible limpo! Arraste da bola até o gol para bater!');
        } else {
          soundEngine.playWhistle('foul');
          finishOutcome(
            { success: false, score: 30, detail: 'Zagueiro fechou a porta no drible!' },
            'DESARMADO!',
            '#EF4444'
          );
        }
        return;
      }
    }

    if (sim.phase === 'AIM_SHOT' || sim.phase === 'BUILD') {
      e.currentTarget.setPointerCapture(e.pointerId);
      sim.dragStart = pt;
      sim.dragCurrent = pt;
      sim.dragPoints = [pt];
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (!sim || !sim.dragStart) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    sim.dragCurrent = pt;
    sim.dragPoints.push(pt);
    if (sim.dragPoints.length > 30) sim.dragPoints.shift();
  };

  const handlePointerUp = () => {
    const sim = simRef.current;
    if (!sim || !sim.dragStart || !sim.dragCurrent) return;
    const start = sim.dragStart;
    const end = sim.dragCurrent;
    const points = [...sim.dragPoints];

    sim.dragStart = null;
    sim.dragCurrent = null;
    sim.dragPoints = [];

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dragDist = Math.hypot(dx, dy);

    if (dragDist < 18 || dy >= -8) {
      // Too short or dragged backwards -> ignore
      return;
    }

    // Calculate curve from lateral deviation of midpoint relative to straight line
    let maxDev = 0;
    if (points.length >= 4) {
      const len = Math.hypot(dx, dy) || 1;
      for (const p of points) {
        // Signed distance from line start->end
        const signed = ((p.x - start.x) * -dy + (p.y - start.y) * dx) / len;
        if (Math.abs(signed) > Math.abs(maxDev)) {
          maxDev = signed;
        }
      }
    }

    // OVR determines ball velocity, curve power & accuracy dispersion
    const ovrNorm = clamp((playerOvr - 40) / 59, 0, 1);
    const power = clamp(dragDist / 160, 0.45, 1.0);
    const speed = (290 + ovrNorm * 165) * (0.75 + power * 0.35);

    // Slight realistic scatter inversely proportional to OVR
    const maxScatter = (1 - ovrNorm) * 0.16;
    const scatterAngle = (Math.random() * 2 - 1) * maxScatter;

    const baseAngle = Math.atan2(dy, dx) + scatterAngle;
    sim.ballVel = {
      x: Math.cos(baseAngle) * speed,
      y: Math.sin(baseAngle) * speed,
    };

    // Curve acceleration bends ball horizontally
    sim.curveAccel = clamp(-maxDev * (2.6 + ovrNorm * 2.2), -260, 260);

    // Opponent GK reads shot target roughly
    const estimatedTargetX = clamp(
      sim.ball.x + (sim.ballVel.x + sim.curveAccel * 0.25) * 0.42,
      GOAL_LEFT + 14,
      GOAL_RIGHT - 14
    );
    const gkReactionError = (1 - opponentOvr / 100) * (Math.random() * 54 - 27);
    sim.gkTargetX = clamp(estimatedTargetX + gkReactionError, GOAL_LEFT + 14, GOAL_RIGHT - 14);

    sim.phase = 'BALL_FLIGHT';
    soundEngine.playKick(power);
  };

  const triggerTackleButton = () => {
    const sim = simRef.current;
    if (!sim || sim.outcomeSent) return;
    if (sim.phase === 'TACKLE_RUN' && !sim.tackleTriggered) {
      sim.tackleTriggered = true;
      soundEngine.playClick();
    }
  };

  const triggerGkDive = (zone: 'LEFT' | 'CENTER' | 'RIGHT') => {
    const sim = simRef.current;
    if (!sim || sim.outcomeSent) return;
    if (sim.phase === 'GK_WINDUP' || sim.phase === 'GK_FLIGHT') {
      sim.gkUserZone = zone;
      sim.gkUserX = zone === 'LEFT' ? GOAL_LEFT + 22 : zone === 'RIGHT' ? GOAL_RIGHT - 22 : 180;
      soundEngine.playClick();
    }
  };

  return (
    <div className="flex flex-col items-center w-full select-none">
      {/* Instruction strip */}
      <div className="w-full max-w-[360px] mb-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-center">
        <p className="text-xs font-medium text-slate-200 leading-snug">{phaseLabel}</p>
      </div>

      {/* Canvas Container */}
      <div className="relative w-full max-w-[360px] aspect-[3/4] rounded-xl overflow-hidden border-2 border-slate-700/90 shadow-2xl bg-[#146B3A]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-full touch-none cursor-crosshair block"
        />
      </div>

      {/* Ergonomic mobile/desktop quick action buttons below canvas */}
      {!finished && resolvedMode === 'DEFEND_TACKLE' && (
        <button
          type="button"
          onClick={triggerTackleButton}
          className="mt-3 w-full max-w-[360px] h-12 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display text-lg font-extrabold tracking-wide uppercase transition-transform cursor-pointer"
        >
          Dar Carrinho / Interceptar
        </button>
      )}

      {!finished && resolvedMode === 'DEFEND_GK' && (
        <div className="mt-3 grid grid-cols-3 gap-2 w-full max-w-[360px]">
          <button
            type="button"
            onClick={() => triggerGkDive('LEFT')}
            className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-sm active:scale-[0.97] transition-transform cursor-pointer"
          >
            Canto Esq.
          </button>
          <button
            type="button"
            onClick={() => triggerGkDive('CENTER')}
            className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-sm active:scale-[0.97] transition-transform cursor-pointer"
          >
            Centro
          </button>
          <button
            type="button"
            onClick={() => triggerGkDive('RIGHT')}
            className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-sm active:scale-[0.97] transition-transform cursor-pointer"
          >
            Canto Dir.
          </button>
        </div>
      )}
    </div>
  );
};

function drawPitchFrame(
  ctx: CanvasRenderingContext2D,
  sim: NonNullable<React.RefObject<any>['current']>,
  resolvedMode: KeyMomentType,
  userColor: string,
  userSecondary: string,
  oppColor: string,
  oppSecondary: string
) {
  ctx.clearRect(0, 0, W, H);

  // 1. Mowed turf stripes
  const stripeH = 34;
  for (let y = 0; y < H; y += stripeH) {
    ctx.fillStyle = Math.floor(y / stripeH) % 2 === 0 ? '#16753F' : '#1B8649';
    ctx.fillRect(0, y, W, stripeH);
  }

  // 2. Pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;

  // Touchlines
  ctx.strokeRect(18, TOP_GOAL_Y, W - 36, BOT_GOAL_Y - TOP_GOAL_Y);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(18, H / 2);
  ctx.lineTo(W - 18, H / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Top Penalty Box
  ctx.strokeRect(85, TOP_GOAL_Y, 190, 92);
  ctx.strokeRect(128, TOP_GOAL_Y, 104, 34);
  ctx.beginPath();
  ctx.arc(W / 2, TOP_GOAL_Y + 74, 34, 0.28 * Math.PI, 0.72 * Math.PI);
  ctx.stroke();

  // Bottom Penalty Box
  ctx.strokeRect(85, BOT_GOAL_Y - 92, 190, 92);
  ctx.strokeRect(128, BOT_GOAL_Y - 34, 104, 34);
  ctx.beginPath();
  ctx.arc(W / 2, BOT_GOAL_Y - 74, 34, 1.28 * Math.PI, 1.72 * Math.PI);
  ctx.stroke();

  // 3. Goals & Netting
  const drawGoal = (y: number, isTop: boolean) => {
    const netDepth = 18;
    const ripple = sim.netRipple * Math.sin(sim.elapsed * 28) * 5;
    const netY = isTop ? y - netDepth + ripple : y + netDepth + ripple;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(GOAL_LEFT, y);
    ctx.lineTo(GOAL_LEFT + 6, netY);
    ctx.lineTo(GOAL_RIGHT - 6, netY);
    ctx.lineTo(GOAL_RIGHT, y);
    ctx.closePath();
    ctx.fill();

    // Goalposts
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(GOAL_LEFT, y);
    ctx.lineTo(GOAL_LEFT + 6, netY);
    ctx.lineTo(GOAL_RIGHT - 6, netY);
    ctx.lineTo(GOAL_RIGHT, y);
    ctx.stroke();
  };

  drawGoal(TOP_GOAL_Y, true);
  drawGoal(BOT_GOAL_Y, false);

  // Trial target zone (corner bonus)
  if (sim.trialTargetX !== null && resolvedMode === 'ATTACK_SHOT') {
    const pulse = 0.5 + 0.5 * Math.sin(sim.elapsed * 6);
    ctx.fillStyle = `rgba(245, 158, 11, ${0.28 + pulse * 0.25})`;
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sim.trialTargetX, TOP_GOAL_Y + 4, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Helper to draw player token
  const drawPlayer = (
    x: number,
    y: number,
    primary: string,
    secondary: string,
    label?: string,
    highlightRing?: boolean
  ) => {
    if (highlightRing) {
      const pulse = 18 + Math.sin(sim.elapsed * 7) * 3;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jersey circle
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();

    // Trim ring
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (label) {
      ctx.fillStyle = primary === '#F8FAFC' || primary === '#EAB308' ? '#0F172A' : '#FFFFFF';
      ctx.font = 'bold 9px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
    }
  };

  // Mode-specific entities
  if (resolvedMode === 'ATTACK_BUILD' || resolvedMode === 'ATTACK_SHOT') {
    // Teammates
    sim.teammates.forEach((tm: Vec2, i: number) => {
      drawPlayer(tm.x, tm.y, userColor, userSecondary, String(i + 9), sim.phase === 'BUILD');
    });

    // Defenders
    sim.defenders.forEach((d: { pos: Vec2 }) => {
      drawPlayer(d.pos.x, d.pos.y, oppColor, oppSecondary);
    });

    // Opposing GK
    drawPlayer(sim.gkPos.x, sim.gkPos.y, '#FACC15', '#1E293B', 'GK');

    // Ball Carrier
    drawPlayer(sim.carrier.x, sim.carrier.y, userColor, userSecondary, '★', sim.phase === 'AIM_SHOT');
  } else if (resolvedMode === 'DEFEND_TACKLE') {
    // Interception zone ring around defender
    const distToRunner = Math.hypot(sim.defPlayer.x - sim.oppRunner.x, sim.defPlayer.y - sim.oppRunner.y);
    const inRange = distToRunner <= sim.tackleRadius;

    ctx.fillStyle = inRange ? 'rgba(16, 185, 129, 0.22)' : 'rgba(245, 158, 11, 0.12)';
    ctx.strokeStyle = inRange ? '#10B981' : '#F59E0B';
    ctx.lineWidth = inRange ? 3 : 2;
    ctx.setLineDash(inRange ? [] : [6, 4]);
    ctx.beginPath();
    ctx.arc(sim.defPlayer.x, sim.defPlayer.y, sim.tackleRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    drawPlayer(sim.defPlayer.x, sim.defPlayer.y, userColor, userSecondary, 'DEF', inRange);
    drawPlayer(sim.oppRunner.x, sim.oppRunner.y, oppColor, oppSecondary, 'ATA');
  } else if (resolvedMode === 'DEFEND_GK') {
    // Highlight chosen GK dive zone
    if (sim.gkUserZone) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      ctx.arc(sim.gkUserX, BOT_GOAL_Y - 14, 22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Show subtle clickable goal zones
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      [GOAL_LEFT + 22, 180, GOAL_RIGHT - 22].forEach((zx) => {
        ctx.beginPath();
        ctx.arc(zx, BOT_GOAL_Y - 14, 15, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    drawPlayer(sim.oppRunner.x, sim.oppRunner.y, oppColor, oppSecondary, 'ATA');
    drawPlayer(sim.gkPos.x, sim.gkPos.y, '#FACC15', '#0F172A', 'GK', true);
  }

  // 4. Aiming curved trajectory preview while dragging
  if (sim.dragStart && sim.dragCurrent) {
    const dx = sim.dragCurrent.x - sim.dragStart.x;
    const dy = sim.dragCurrent.y - sim.dragStart.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 14 && dy < -8) {
      let maxDev = 0;
      const pts: Vec2[] = sim.dragPoints;
      if (pts.length >= 4) {
        const len = dist || 1;
        for (const p of pts) {
          const signed = ((p.x - sim.dragStart.x) * -dy + (p.y - sim.dragStart.y) * dx) / len;
          if (Math.abs(signed) > Math.abs(maxDev)) maxDev = signed;
        }
      }
      const curvePreview = clamp(-maxDev * 1.4, -95, 95);
      const powerRatio = clamp(dist / 160, 0.4, 1);
      const endX = sim.ball.x + (dx / dist) * 200 * powerRatio + curvePreview;
      const endY = sim.ball.y + (dy / dist) * 200 * powerRatio;
      const ctrlX = sim.ball.x + (dx / dist) * 100 * powerRatio - curvePreview * 0.35;
      const ctrlY = sim.ball.y + (dy / dist) * 100 * powerRatio;

      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(sim.ball.x, sim.ball.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reticle at tip
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(endX, endY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Ball Trail & Soccer Ball
  if (sim.ballTrail.length > 1) {
    for (let i = 0; i < sim.ballTrail.length; i++) {
      const t = sim.ballTrail[i];
      const alpha = (i + 1) / sim.ballTrail.length;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4 * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ball shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(sim.ball.x + 1, sim.ball.y + 4, 6, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball sphere
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(sim.ball.x, sim.ball.y, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Pentagon center dot
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(sim.ball.x, sim.ball.y, 2, 0, Math.PI * 2);
  ctx.fill();

  // 6. Particles
  for (const p of sim.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 7. Result Banner overlay on canvas
  if (sim.bannerText) {
    ctx.fillStyle = 'rgba(11, 17, 23, 0.86)';
    ctx.fillRect(24, H / 2 - 34, W - 48, 68);
    ctx.strokeStyle = sim.bannerColor;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, H / 2 - 34, W - 48, 68);

    ctx.fillStyle = sim.bannerColor;
    ctx.font = '800 26px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sim.bannerText, W / 2, H / 2 + 1);
  }
}
