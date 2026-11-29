<script lang="ts">
import { tester } from '@dgrpg/sim';
import MainMenu from './MainMenu.svelte';
import { goBack, goHome, goTo, navigation } from './nav-store.svelte.ts';
import PlayScreen from './PlayScreen.svelte';
import ScreenFrame from './ScreenFrame.svelte';

const screen = $derived(navigation.current);
</script>

{#if screen.kind === 'menu'}
  <MainMenu
    entries={[
      { label: 'Quick round', hint: 'Tester character', run: () => goTo({ kind: 'play', characterId: undefined, courseId: '' }) },
      { label: 'Continue', hint: 'Needs saves', disabled: true, run: () => {} },
      { label: 'Characters', disabled: true, run: () => {} },
      { label: 'Career', disabled: true, run: () => {} },
      { label: 'Settings', run: () => goTo({ kind: 'settings' }) },
    ]}
  />
{:else if screen.kind === 'play'}
  <PlayScreen initialCourseId={screen.courseId || undefined} player={tester} onExit={goHome} />
{:else if screen.kind === 'settings'}
  <ScreenFrame title="Settings" onBack={goBack}>
    <p>Nothing to set yet.</p>
  </ScreenFrame>
{:else}
  <ScreenFrame title="Not built yet" onBack={goBack}>
    <p>This screen arrives in a later step.</p>
  </ScreenFrame>
{/if}
