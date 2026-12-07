// The quest list in the HUD. The game writes the list to questStore a few times a second (only when it changed);
// this component re-renders from the store. It renders straight into <ul id="questlist">, so Q still hides it.
import { questStore } from './store.js';
import { useStore } from './hooks.js';

function QuestItem({ quest }) {
  return (
    <li className={quest.state.join(' ')}>
      {quest.title}
      {quest.lines.map((line, i) => <small key={i}>{line}</small>)}
    </li>
  );
}

export function QuestList() {
  const quests = useStore(questStore);
  return <>{quests.map((q) => <QuestItem key={q.id} quest={q} />)}</>;
}
