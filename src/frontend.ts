import type { SpindleFrontendContext } from 'lumiverse-spindle-types';
import { draggable, type Point } from './drag';

const SIZE = 96;
const POS_KEY = 'mousey-float:position-v1';
/** The sitting picture lives in the active theme asset bundle (slug assets/mousey-sit.jpg). */
const IMAGE_URL = '/api/v1/theme-assets/5e0452a1-728c-40dd-88c0-99453acfb621/content';

const CSS = `
  :host { all: initial; }
  .mousey {
    position: relative; display: block; width: 100%; height: 100%;
    padding: 0; border: 0; background: transparent; cursor: grab;
    touch-action: none; user-select: none;
    transition: transform .16s ease;
  }
  .mousey[data-dragging] { cursor: grabbing; }
  .mousey img {
    display: block; width: 100%; height: 100%; object-fit: contain;
    pointer-events: none; -webkit-user-drag: none;
    filter: drop-shadow(0 6px 12px rgba(0, 0, 0, .55));
  }
  .mousey:hover { transform: translateY(-3px) scale(1.05); }
  .mousey:active { transform: scale(.96); }
  .mousey:focus-visible { outline: 2px solid var(--lumiverse-primary, #ff9fb8); outline-offset: 4px; border-radius: 16px; }
  .bubble {
    position: absolute; left: 50%; bottom: calc(100% + 6px); transform: translateX(-50%) translateY(4px);
    padding: 5px 10px; border-radius: 10px; white-space: nowrap;
    font: 600 11px/1.3 system-ui, sans-serif;
    color: var(--lumiverse-text, #f2eef4); background: rgba(18, 4, 10, .88);
    border: 1px solid rgba(255, 159, 184, .45);
    opacity: 0; pointer-events: none; transition: opacity .14s ease, transform .14s ease;
  }
  .mousey:hover .bubble, .mousey:focus-visible .bubble { opacity: 1; transform: translateX(-50%) translateY(0); }
  @media (prefers-reduced-motion: reduce) { .mousey, .bubble { transition: none; } }
`;

function readPosition(): Point | undefined {
  try {
    const raw = window.localStorage.getItem(POS_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<Point>;
    if (typeof parsed.x !== 'number' || typeof parsed.y !== 'number') return undefined;
    return { x: parsed.x, y: parsed.y };
  } catch {
    return undefined;
  }
}

function savePosition(point: Point) {
  try {
    window.localStorage.setItem(POS_KEY, JSON.stringify(point));
  } catch {
    /* restricted storage, ignore */
  }
}

type Surface = { kind: string; id: string; label?: string; description?: string; keywords?: string[]; owner?: string };

const AGENT_PATTERN = /lumi\s*-?\s*agent|mousey/i;

function findAgentSurface(surfaces: Surface[]): Surface | undefined {
  return surfaces.find((surface) => AGENT_PATTERN.test(`${surface.id} ${surface.label ?? ''} ${surface.owner ?? ''}`));
}

async function openLumiAgent(ctx: SpindleFrontendContext, button: HTMLElement) {
  const host = ctx.host?.surfaces;
  if (!host) return;
  for (const kind of ['drawer_tab', 'command'] as const) {
    let target: Surface | undefined;
    try {
      target = findAgentSurface(host.list([kind]) as unknown as Surface[]);
    } catch {
      continue;
    }
    if (!target) continue;
    try {
      await host.invoke({ kind, id: target.id });
      return;
    } catch {
      continue;
    }
  }
  button.animate?.(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }],
    { duration: 220 },
  );
}

export function setup(ctx: SpindleFrontendContext): () => void {
  const saved = readPosition();
  const initial = saved ?? {
    x: Math.max(8, window.innerWidth - SIZE - 24),
    y: Math.max(8, window.innerHeight - SIZE - 120),
  };

  let widget;
  try {
    widget = ctx.ui.createFloatWidget({
      width: SIZE,
      height: SIZE,
      initialPosition: initial,
      snapToEdge: false,
      chromeless: true,
      touchScrollMode: 'native',
      tooltip: 'Mousey — click to open the workshop',
    });
  } catch (error) {
    console.warn('[mousey-float] float widget unavailable', error);
    return () => {};
  }

  widget.root.style.width = '100%';
  widget.root.style.height = '100%';

  const shadow = widget.root.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${CSS}</style>
    <button class="mousey" type="button" aria-label="Open Mousey">
      <img draggable="false" alt="">
      <span class="bubble">Click to open Mousey</span>
    </button>`;
  const button = shadow.querySelector<HTMLButtonElement>('.mousey')!;
  const image = shadow.querySelector<HTMLImageElement>('img')!;
  image.src = IMAGE_URL;

  const drag = draggable(button, widget, () => savePosition(widget.getPosition()));

  let opening = false;
  const onClick = () => {
    if (opening) return;
    opening = true;
    void openLumiAgent(ctx, button).finally(() => {
      setTimeout(() => { opening = false; }, 300);
    });
  };
  button.addEventListener('click', onClick);

  const reposition = () => {
    const point = widget.getPosition();
    widget.moveTo(
      Math.max(8, Math.min(point.x, window.innerWidth - SIZE - 8)),
      Math.max(8, Math.min(point.y, window.innerHeight - SIZE - 8)),
    );
  };
  window.addEventListener('resize', reposition);

  return () => {
    window.removeEventListener('resize', reposition);
    button.removeEventListener('click', onClick);
    drag.destroy();
    widget.destroy();
  };
}
