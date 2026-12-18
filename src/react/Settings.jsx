// The Settings popup. `settings` is the game's own object: each control writes its field and calls apply(), which
// is what makes the change take effect in the 3D world straight away.
import { useField } from './hooks.js';
import { Segmented, Slider, Row } from './parts.jsx';

const QUALITY = [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']];
const CROWD = [['off', 'Off'], ['low', 'Few'], ['normal', 'Normal'], ['high', 'Busy']];
const SEASON = [['auto', 'Semester'], ['fall', 'Fall'], ['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer']];
const TIME = [['cycle', 'Runs'], ['hold', 'Hold morning']];
const ON_OFF = [[false, 'Off'], [true, 'On']];

export function Settings({ settings, apply }) {
  const [quality, setQuality] = useField(settings, 'quality', apply);
  const [crowd, setCrowd] = useField(settings, 'crowd', apply);
  const [season, setSeason] = useField(settings, 'season', apply);
  const [timeMode, setTimeMode] = useField(settings, 'timeMode', apply);
  const [sens, setSens] = useField(settings, 'sens', apply);
  const [invert, setInvert] = useField(settings, 'invert', apply);
  const [fov, setFov] = useField(settings, 'fov', apply);
  const [sfxVol, setSfxVol] = useField(settings, 'sfxVol', apply);
  const [musicVol, setMusicVol] = useField(settings, 'musicVol', apply);
  const [hussEffects, setHussEffects] = useField(settings, 'hussEffects', apply);
  return (
    <>
      <h2>Settings</h2>
      <div className="opts">
        <Row label="Quality"><Segmented label="Quality" options={QUALITY} value={quality} onChange={setQuality} /></Row>
        <Row label="Crowds"><Segmented label="Crowds" options={CROWD} value={crowd || 'normal'} onChange={setCrowd} /></Row>
        <Row label="Season"><Segmented label="Season" options={SEASON} value={season || 'auto'} onChange={setSeason} /></Row>
        <Row label="Time of day"><Segmented label="Time of day" options={TIME} value={timeMode} onChange={setTimeMode} /></Row>
        <Row label="Huss text and bike wings"><Segmented label="Huss text and bike wings" options={ON_OFF} value={!!hussEffects} onChange={setHussEffects} /></Row>
        <Row label="Mouse speed"><Slider label="Mouse speed" min={0.3} max={2.5} step={0.1} value={sens} onChange={setSens} /></Row>
        <Row label="Invert look"><Segmented label="Invert look" options={ON_OFF} value={!!invert} onChange={setInvert} /></Row>
        <Row label="Field of view"><Slider label="Field of view" min={45} max={80} step={1} value={fov} onChange={setFov} /></Row>
        <Row label="Sound volume"><Slider label="Sound volume" min={0} max={1} step={0.05} value={sfxVol ?? 1} onChange={setSfxVol} /></Row>
        <Row label="Music volume"><Slider label="Music volume" min={0} max={1} step={0.05} value={musicVol ?? 1} onChange={setMusicVol} /></Row>
      </div>
    </>
  );
}
