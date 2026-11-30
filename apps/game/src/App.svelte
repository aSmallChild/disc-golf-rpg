<script lang="ts">
import {
  condense,
  type GameState,
  makeKit,
  type NamedLoadout,
  recordEventRound,
  recordEvents,
  recordRound,
  statEventsFrom,
  toProgress,
  totalScore,
  usableLoadout,
} from '@dgrpg/career';
import { findSave, putSave, updateEntry, withLast } from '@dgrpg/save';
import { type Loadout, type RoundState, tester } from '@dgrpg/sim';
import { onMount } from 'svelte';
import CareerScreen from './CareerScreen.svelte';
import CharacterLanding from './CharacterLanding.svelte';
import CharacterSelect from './CharacterSelect.svelte';
import CourseSelect from './CourseSelect.svelte';
import DiscShopScreen from './DiscShopScreen.svelte';
import InventoryScreen from './InventoryScreen.svelte';
import MainMenu from './MainMenu.svelte';
import { goBack, goHome, goTo, navigation } from './nav-store.svelte.ts';
import PlayScreen from './PlayScreen.svelte';
import { initProfile, profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import SettingsScreen from './SettingsScreen.svelte';
import ShopScreen from './ShopScreen.svelte';
import SkillsScreen from './SkillsScreen.svelte';
import StatsScreen from './StatsScreen.svelte';
import { playerFromCharacter } from './sim-adapter.ts';

const screen = $derived(navigation.current);

onMount(() => {
  void initProfile();
});

const lastEntry = $derived(
  profile.save.lastCharacterId ? findSave(profile.save, profile.save.lastCharacterId) : undefined,
);

const openLanding = (characterId: string) => {
  updateSave((save) => withLast(save, characterId));
  goTo({ kind: 'landing', characterId });
};

/** Stats from a throw. The clock is read here, at the edge: the pure functions take the time as an argument. */
const recordShot = (characterId: string, before: RoundState, after: RoundState) => {
  const now = Date.now();
  const events = statEventsFrom(before, after, now);
  updateSave((save) =>
    updateEntry(save, characterId, (e) => ({
      ...e,
      // The throw wore the disc in hand: keep that on the character.
      character: after.player.discs ? { ...e.character, discs: after.player.discs } : e.character,
      stats: condense(recordEvents(e.stats, events), now),
    })),
  );
};

const recordFinished = (characterId: string, game: GameState) => {
  updateSave((save) =>
    updateEntry(save, characterId, (e) => ({
      ...e,
      stats: recordRound(e.stats, { courseId: game.course.id, at: Date.now(), holes: game.scorecard }),
    })),
  );
};

/** The gear taken onto the course: what is worn, plus an optional second loadout to toggle to. */
const kitFor = (
  worn: Loadout,
  inventory: readonly string[],
  stored: readonly NamedLoadout[],
  secondId: string | undefined,
) => {
  const second = stored.find((candidate) => candidate.id === secondId);
  return makeKit(worn, second ? usableLoadout(second.loadout, inventory) : undefined);
};

const continueLast = () => {
  if (lastEntry) openLanding(lastEntry.character.id);
};
</script>

{#if !profile.ready}
  <ScreenFrame title="Disc Golf RPG"><p class="muted">Loading…</p></ScreenFrame>
{:else if screen.kind === 'menu'}
  <MainMenu
    entries={[
      {
        label: 'Continue',
        hint: lastEntry ? lastEntry.character.name : 'No saved character',
        disabled: !lastEntry,
        run: continueLast,
      },
      { label: 'Characters', run: () => goTo({ kind: 'characters' }) },
      {
        label: 'Quick round',
        hint: 'Tester, everything unlocked',
        run: () => goTo({ kind: 'play', characterId: undefined, courseId: '', resume: false, secondLoadoutId: undefined }),
      },
      {
        label: 'Career',
        hint: lastEntry ? lastEntry.character.name : 'No saved character',
        disabled: !lastEntry,
        run: () => lastEntry && goTo({ kind: 'career', characterId: lastEntry.character.id }),
      },
      { label: 'Settings', run: () => goTo({ kind: 'settings' }) },
    ]}
  />
{:else if screen.kind === 'characters'}
  <CharacterSelect onBack={goBack} onOpen={openLanding} />
{:else if screen.kind === 'landing'}
  <CharacterLanding characterId={screen.characterId} />
{:else if screen.kind === 'courses'}
  <CourseSelect
    onBack={goBack}
    lastCourseId={profile.save.lastCourseId}
    loadouts={(screen.characterId ? findSave(profile.save, screen.characterId)?.loadouts : undefined) ?? []}
    onPlay={(courseId, secondLoadoutId) => {
      const characterId = screen.characterId;
      if (characterId) updateSave((save) => withLast(save, characterId, courseId));
      goTo({ kind: 'play', characterId, courseId, resume: false, secondLoadoutId });
    }}
  />
{:else if screen.kind === 'play'}
  {@const characterId = screen.characterId}
  {@const entry = characterId ? findSave(profile.save, characterId) : undefined}
  <PlayScreen
    initialCourseId={screen.courseId || undefined}
    player={entry ? playerFromCharacter(entry.character) : tester}
    character={entry?.character}
    resume={screen.resume ? entry?.game : undefined}
    kit={entry ? kitFor(entry.character.loadout, entry.character.inventory, entry.loadouts, screen.secondLoadoutId) : undefined}
    playerFor={entry ? (loadout) => playerFromCharacter({ ...entry.character, loadout }) : undefined}
    onExit={goHome}
    onShot={(before, after) => {
      if (characterId) recordShot(characterId, before, after);
    }}
    onFinished={(game) => {
      if (characterId) recordFinished(characterId, game);
    }}
    onProgress={(game) => {
      if (!characterId) return;
      // A finished game is not resumable: clear it. Stats are recorded in onFinished.
      updateSave((save) => {
        const current = findSave(save, characterId);
        if (!current) return save;
        const { game: _old, ...rest } = current;
        return putSave(
          save,
          game.status === 'finished' ? rest : { ...rest, game: toProgress(game) },
        );
      });
    }}
  />
{:else if screen.kind === 'skills'}
  <SkillsScreen characterId={screen.characterId} />
{:else if screen.kind === 'inventory'}
  <InventoryScreen characterId={screen.characterId} />
{:else if screen.kind === 'career'}
  <CareerScreen characterId={screen.characterId} />
{:else if screen.kind === 'event-round'}
  {@const characterId = screen.characterId}
  {@const entry = findSave(profile.save, characterId)}
  {#if entry}
    <PlayScreen
      eventMode
      initialCourseId={screen.courseId || undefined}
      player={playerFromCharacter(entry.character)}
      onExit={goBack}
      onShot={(before, after) => recordShot(characterId, before, after)}
      onFinished={(game) => {
        recordFinished(characterId, game);
        updateSave((save) =>
          updateEntry(save, characterId, (e) => ({
            ...e,
            ...(e.career ? { career: recordEventRound(e.career, totalScore(game.scorecard).relative) } : {}),
          })),
        );
      }}
    />
  {/if}
{:else if screen.kind === 'disc-shop'}
  <DiscShopScreen characterId={screen.characterId} />
{:else if screen.kind === 'shop'}
  <ShopScreen characterId={screen.characterId} />
{:else if screen.kind === 'stats'}
  <StatsScreen characterId={screen.characterId} />
{:else if screen.kind === 'settings'}
  <SettingsScreen onBack={goBack} />
{:else}
  <ScreenFrame title="Not built yet" onBack={goBack}>
    <p>This screen arrives in a later step.</p>
  </ScreenFrame>
{/if}
