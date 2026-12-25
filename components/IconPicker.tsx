const ICONS = [
  "🥩", "🍗", "🍖", "🥓", "🐟", "🦐", "🦑", "🥬", "🥕", "🍅", "🥔", "🧅", "🥦", "🌽", "🍄", "🌶️",
  "🍋", "🍎", "🍌", "🍇", "🧀", "🥛", "🥚", "🧈", "🍞", "🥖", "🍕", "🍔", "🍝", "🍚", "🫘", "🥜",
  "🫒", "🧂", "🥫", "🍫", "🍦", "🍰", "🍷", "🍺", "🥃", "☕", "🧃", "💧", "🧻", "🧽", "🧴", "📦",
];

/** Tap-to-pick icon grid. Works without JavaScript: radios styled as buttons. */
export default function IconPicker({ id, defaultValue = "📦" }: { id: string; defaultValue?: string }) {
  const list = ICONS.includes(defaultValue) ? ICONS : [defaultValue, ...ICONS];
  return (
    <fieldset className="picker-set">
      <legend className="sub">Εικονίδιο</legend>
      <div className="picker" role="radiogroup">
        {list.map((e) => (
          <label className="pick" key={e}>
            <input type="radio" name="icon" value={e} defaultChecked={e === defaultValue} />
            <span aria-label={e}>{e}</span>
          </label>
        ))}
      </div>
      <label className="f" htmlFor={id} style={{ maxWidth: 220 }}>Άλλο εικονίδιο (προαιρετικά)
        <input id={id} name="icon_custom" maxLength={8} placeholder="Επικόλλησε ένα emoji" />
      </label>
    </fieldset>
  );
}
