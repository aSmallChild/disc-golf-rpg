<script lang="ts">
import {
  ATTRIBUTE_MAX,
  ATTRIBUTE_MIN,
  attributeIds,
  holdsDisc,
  ownsSkill,
  wearsGear,
  windDegreesOf,
  withAttribute,
  withDisc,
  withEverySkill,
  withGear,
  withNoSkills,
  withSkill,
  withWeather,
} from './cheats.ts';
import {
  attributeLabels,
  type Character,
  type Conditions,
  catalogue,
  discCatalogue,
  skillTree,
} from './sim-adapter.ts';

const {
  character,
  conditions,
  composure,
  onCharacter,
  onComposure,
  onConditions,
}: {
  character: Character;
  conditions: Conditions;
  onCharacter: (next: Character) => void;
  onConditions: (next: Conditions) => void;
  /** Where the composure meter stands on this hole. */
  composure: number | undefined;
  onComposure: (next: number) => void;
} = $props();

let open = $state(true);
const times = ['day', 'dusk', 'night'] as const;
const num = (event: Event & { currentTarget: HTMLInputElement }) => Number(event.currentTarget.value);
</script>

<section class="cheats" aria-label="Cheats">
  <button type="button" class="head" onclick={() => (open = !open)}>Cheats {open ? '▾' : '▸'}</button>
  {#if open}
    <h3>Attributes</h3>
    <div class="grid">
      {#each attributeIds as id (id)}
        <label>
          {attributeLabels[id]}
          <input
            type="number"
            min={ATTRIBUTE_MIN}
            max={ATTRIBUTE_MAX}
            value={character.attributes[id]}
            onchange={(event) => onCharacter(withAttribute(character, id, num(event)))}
          />
        </label>
      {/each}
    </div>

    <h3>Skills</h3>
    <div class="row">
      <button type="button" onclick={() => onCharacter(withEverySkill(character))}>All</button>
      <button type="button" onclick={() => onCharacter(withNoSkills(character))}>None</button>
    </div>
    <ul>
      {#each skillTree as node (node.id)}
        <li>
          <label title={node.description}>
            <input
              type="checkbox"
              checked={ownsSkill(character, node.id)}
              onchange={(event) => onCharacter(withSkill(character, node.id, event.currentTarget.checked))}
            />
            {node.name}
          </label>
        </li>
      {/each}
    </ul>

    <h3>Gear</h3>
    <ul>
      {#each catalogue as item (item.id)}
        <li>
          <label>
            <input
              type="checkbox"
              checked={wearsGear(character, item.id)}
              onchange={(event) => onCharacter(withGear(character, item.id, event.currentTarget.checked))}
            />
            {item.name} <small>({item.slot})</small>
          </label>
        </li>
      {/each}
    </ul>

    <h3>Discs in the bag</h3>
    <div class="row">
      <button type="button" onclick={() => onCharacter(discCatalogue.reduce((next, disc) => withDisc(next, disc.id, true), character))}>All</button>
      <button type="button" onclick={() => onCharacter(discCatalogue.reduce((next, disc) => withDisc(next, disc.id, false), character))}>None</button>
    </div>
    <ul>
      {#each discCatalogue as disc (disc.id)}
        <li>
          <label>
            <input
              type="checkbox"
              checked={holdsDisc(character, disc.id)}
              onchange={(event) => onCharacter(withDisc(character, disc.id, event.currentTarget.checked))}
            />
            {disc.name} <small>({disc.type}, {disc.speed})</small>
          </label>
        </li>
      {/each}
    </ul>

    <h3>Composure (this hole)</h3>
    <div class="grid">
      <label>
        Meter, 0 to 100
        <input
          type="number"
          min="0"
          max="100"
          step="5"
          value={composure ?? 70}
          onchange={(event) => onComposure(num(event))}
        />
      </label>
    </div>

    <h3>Weather (this hole)</h3>
    <div class="grid">
      <label>
        Rain
        <select
          value={conditions.rain}
          onchange={(event) => onConditions(withWeather(conditions, { rain: Number(event.currentTarget.value) as 0 | 1 | 2 }))}
        >
          <option value={0}>None</option>
          <option value={1}>Rain</option>
          <option value={2}>Heavy</option>
        </select>
      </label>
      <label>
        Light
        <select
          value={conditions.timeOfDay}
          onchange={(event) => onConditions(withWeather(conditions, { timeOfDay: event.currentTarget.value as (typeof times)[number] }))}
        >
          {#each times as time (time)}<option value={time}>{time}</option>{/each}
        </select>
      </label>
      <label>
        Wind m/s
        <input type="number" min="0" max="20" step="0.5" value={conditions.wind.speed} onchange={(event) => onConditions(withWeather(conditions, { windSpeed: num(event) }))} />
      </label>
      <label>
        Wind direction °
        <input type="number" min="0" max="359" step="15" value={windDegreesOf(conditions)} onchange={(event) => onConditions(withWeather(conditions, { windDegrees: num(event) }))} />
      </label>
      <label>
        Temp °C
        <input type="number" min="-20" max="45" value={conditions.temperature} onchange={(event) => onConditions(withWeather(conditions, { temperature: num(event) }))} />
      </label>
    </div>
  {/if}
</section>

<style>
  .cheats {
    margin-top: 0.5rem;
    padding: 0.4rem 0.9rem 0.4rem 0.5rem;
    /* Keep room for the scrollbar so it never sits on top of the number boxes. */
    scrollbar-gutter: stable;
    border: 1px dashed var(--ui-bad);
    font-size: 0.8rem;
    max-height: 22rem;
    overflow-y: auto;
  }

  h3 {
    margin: 0.5rem 0 0.2rem;
    font-size: 0.85rem;
    color: var(--ui-muted);
  }

  .head,
  .row button {
    font: inherit;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
    padding: 0.1rem 0.5rem;
    cursor: pointer;
  }

  .row {
    display: flex;
    gap: 0.4rem;
  }

  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.25rem 0.5rem;
  }

  .grid label {
    display: flex;
    flex-direction: column;
  }

  input[type='number'],
  select {
    font: inherit;
    width: 100%;
    color: var(--ui-text);
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
</style>
