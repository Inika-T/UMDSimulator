// Where React meets the rest of the game (which is plain JS and three.js). ui.js calls these; nothing else imports React.
import { createRoot } from 'react-dom/client';
import { Controls } from './Controls.jsx';
import { Settings } from './Settings.jsx';
import { Customize } from './Customize.jsx';
import { Quiz } from './Quiz.jsx';
import { QuestList } from './QuestList.jsx';

// One popup at a time: the modal body is replaced for every popup, so the old React tree is unmounted first.
let sheet = null;
export function closeSheet() { sheet?.unmount(); sheet = null; }
function openSheet(el, node) { closeSheet(); sheet = createRoot(el); sheet.render(node); }

export const showControls = (el) => openSheet(el, <Controls />);
export const showSettings = (el, settings, apply) => openSheet(el, <Settings settings={settings} apply={apply} />);
export const showCustomize = (el, look, looks, applyLook, onDone) => openSheet(el, <Customize look={look} looks={looks} applyLook={applyLook} onDone={onDone} />);
export const showQuiz = (el, questions, onScore, onDone) => openSheet(el, <Quiz questions={questions} onScore={onScore} onDone={onDone} />);

// the quest list lives for the whole session
let quests = null;
export function mountQuestList(ul) { if (quests) return; quests = createRoot(ul); quests.render(<QuestList />); }
