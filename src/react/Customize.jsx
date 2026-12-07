// "Your student": skin, hair, hair style, top and bottoms. `look` is the game's object (indexes into LOOKS);
// applyLook() recolours the 3D character behind the popup as you click.
import { useField, useKey } from './hooks.js';
import { Segmented, Swatches, Row } from './parts.jsx';

export function Customize({ look, looks, applyLook, onDone }) {
  const [skin, setSkin] = useField(look, 'skin', applyLook);
  const [hair, setHair] = useField(look, 'hair', applyLook);
  const [hairStyle, setHairStyle] = useField(look, 'hairStyle', applyLook);
  const [top, setTop] = useField(look, 'top', applyLook);
  const [bottom, setBottom] = useField(look, 'bottom', applyLook);
  useKey('Enter', onDone); // Enter is the Done button
  return (
    <>
      <h2>Your student</h2>
      <div className="opts">
        <Row label="Skin"><Swatches label="skin" colors={looks.skin} value={skin} onChange={setSkin} /></Row>
        <Row label="Hair"><Swatches label="hair" colors={looks.hair} value={hair} onChange={setHair} /></Row>
        <Row label="Hair style"><Segmented label="Hair style" options={looks.hairStyle.map((h, i) => [i, h])} value={hairStyle} onChange={setHairStyle} /></Row>
        <Row label="Top"><Swatches label="top" colors={looks.top} value={top} onChange={setTop} /></Row>
        <Row label="Bottoms"><Swatches label="bottom" colors={looks.bottom} value={bottom} onChange={setBottom} /></Row>
      </div>
      <div className="actions"><button className="primary" onClick={onDone}>Done</button></div>
    </>
  );
}
