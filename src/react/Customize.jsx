import { useLayoutEffect, useRef, useState } from 'react';
import { LOOKS, randomLook, SWATCH_ORDER } from '../looks.js';
import { useKey } from './hooks.js';

const tabs = {
  Face: [['skin','Skin tone'],['eyes','Eye color'],['face','Features'],['glasses','Glasses']],
  Hair: [['hair','Hair color'],['hairStyle','Hairstyle']],
  Tops: [['top','Top color'],['topStyle','Top']],
  Bottoms: [['bottom','Bottom color'],['bottomStyle','Bottoms']],
  Gear: [['shoes','Shoe color'],['shoeStyle','Shoes'],['bag','Bag'],['pack','Bag color']],
  Presets: [['preset','Choose a look']],
};
const icons = {
  Face: 'M4 11a8 9 0 1 0 16 0 8 9 0 1 0-16 0M9 10v1m6-1v1m-6 4q3 3 6 0',
  Hair: 'M4 14V9a8 7 0 0 1 16 0v5m-16-2q8-1 10-7 0 5 6 6M6 12q0 9 6 9t6-10',
  Tops: 'M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3q-4 6-8 0Z',
  Bottoms: 'M6 3h12l2 18h-6L12 9l-2 12H4L6 3Zm0 4h12',
  Gear: 'M9 5V3h6v2M5 20V11q0-6 7-6t7 6v9q0 1-1 1H6q-1 0-1-1Zm3 0v-6h8v6M10 10h4',
  Presets: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  Shuffle: 'M3 6h2q3 0 7 6t7 6h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q2-3 4-3h2m-3-3 3 3-3 3',
  Zoom: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6M10 7v6',
  Out: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6',
  Left: 'm15 5-7 7 7 7', Right: 'm9 5 7 7-7 7',
  Reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
};
function Icon({ name }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]}/></svg>;
}

export function Customize({ look, portrait, onDone }) {
  const [draft, setDraft] = useState({ ...look });
  const [tab, setTab] = useState(look.preset ? 'Presets' : 'Face');
  const [zoom, setZoom] = useState(false);
  const stage = useRef(null), drag = useRef(null), grid = useRef(null);
  useLayoutEffect(() => {
    portrait.attach(stage.current);
    stage.current.focus({ preventScroll:true });
  }, [portrait]);
  useLayoutEffect(() => { portrait.dress(draft); }, [portrait,draft]);
  useLayoutEffect(() => {
    if (grid.current) return portrait.tiles(grid.current,grid.current.dataset.field,draft);
  }, [portrait,tab,draft]);
  useKey('Escape', () => onDone());
  function start(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!e.isPrimary || drag.current === null) return;
    portrait.rotate((e.clientX-drag.current)*.014);
    drag.current = e.clientX;
  }
  return (
    <div className="wardrobe">
      <div className="closet">
        <header>
          <h2>Your student</h2>
          <button className="shuffle" onClick={() => setDraft(randomLook())}><Icon name="Shuffle"/>Shuffle</button>
        </header>
        <nav aria-label="Customize">
          {Object.keys(tabs).map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            <Icon name={t}/>{t}
          </button>)}
        </nav>
        <div className="choices" key={tab}>
          {draft.preset > 0 && tab !== 'Presets' &&
            <p className="preset-note">Editing your student removes the {LOOKS.preset[draft.preset]} costume.</p>}
          {tabs[tab].map(([field,label]) => {
            if (field === 'pack' && draft.bag) return null;
            const values = LOOKS[field], swatch = values[0].startsWith('#');
            const tiles = ['hairStyle','topStyle','bottomStyle','shoeStyle','preset'].includes(field);
            const order = SWATCH_ORDER[field] ?? values.keys();
            return <section key={field} role="group" aria-label={label}>
              <h3>{label}</h3>
              <div ref={tiles ? grid : null} data-field={field} className={tiles ? `look-tiles ${field}` : swatch ? `dyes ${field}` : 'cuts'}>
                {Array.from(order,(i,position) => <button key={i} aria-pressed={i === draft[field]}
                  aria-label={swatch ? `${label} ${position+1}` : values[i]} title={swatch ? values[i] : undefined}
                  style={swatch ? { backgroundColor:values[i] } : undefined}
                  onClick={() => setDraft({ ...draft, preset:0, [field]:i })}>
                  {swatch ? null : values[i]}
                </button>)}
              </div>
            </section>;
          })}
        </div>
        <footer>
          <button onClick={() => setDraft({ ...look })}><Icon name="Reset"/>Reset</button>
          <button className="save-look" onClick={() => onDone(draft)}>Done</button>
        </footer>
      </div>
      <div className={'studio' + (zoom ? ' zoom' : '')}>
        <button className="zoom-btn" aria-pressed={zoom} onClick={() => { setZoom(!zoom); portrait.zoom(!zoom); }}>
          <Icon name={zoom ? 'Out' : 'Zoom'}/>{zoom ? 'Full body' : 'Closer'}
        </button>
        <div className="stage" role="group" tabIndex="0" aria-label="Student preview. Drag or use arrow keys to rotate."
          ref={stage} onPointerDown={start} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={e => {
            if (['ArrowLeft','ArrowRight'].includes(e.key)) {
              e.preventDefault(); portrait.rotate(e.key === 'ArrowLeft' ? -.3 : .3);
            }
          }}/>
        <div className="turn">
          <button aria-label="Rotate left" onClick={() => portrait.rotate(-Math.PI/4)}><Icon name="Left"/></button>
          <span>Drag to rotate</span>
          <button aria-label="Rotate right" onClick={() => portrait.rotate(Math.PI/4)}><Icon name="Right"/></button>
        </div>
      </div>
    </div>
  );
}
