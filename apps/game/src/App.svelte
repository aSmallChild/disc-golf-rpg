<script lang="ts">
import { toProgress } from '@dgrpg/career';
import { findSave, putSave, withLast } from '@dgrpg/save';
import { tester } from '@dgrpg/sim';
import { onMount } from 'svelte';
import CharacterLanding from './CharacterLanding.svelte';
import CharacterSelect from './CharacterSelect.svelte';
import CourseSelect from './CourseSelect.svelte';
import InventoryScreen from './InventoryScreen.svelte';
import MainMenu from './MainMenu.svelte';
import { goBack, goHome, goTo, navigation } from './nav-store.svelte.ts';
import PlayScreen from './PlayScreen.svelte';
import { initProfile, profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import SettingsScreen from './SettingsScreen.svelte';
import SkillsScreen from './SkillsScreen.svelte';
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
        run: () => goTo({ kind: 'play', characterId: undefined, courseId: '', resume: false }),
      },
      { label: 'Career', hint: 'Not built yet', disabled: true, run: () => {} },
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
    onPlay={(courseId) => {
      const characterId = screen.characterId;
      if (characterId) updateSave((save) => withLast(save, characterId, courseId));
      goTo({ kind: 'play', characterId, courseId, resume: false });
    }}
  />
{:else if screen.kind === 'play'}
  {@const characterId = screen.characterId}
  {@const entry = characterId ? findSave(profile.save, characterId) : undefined}
  <PlayScreen
    initialCourseId={screen.courseId || undefined}
    player={entry ? playerFromCharacter(entry.character) : tester}
    resume={screen.resume ? entry?.game : undefined}
    onExit={goHome}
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
{:else if screen.kind === 'settings'}
  <SettingsScreen onBack={goBack} />
{:else}
  <ScreenFrame title="Not built yet" onBack={goBack}>
    <p>This screen arrives in a later step.</p>
  </ScreenFrame>
{/if}
