

## Theme Toggle Enhancement

Based on your illustrations and video, I'll refine the theme toggle to ensure a polished, smooth experience:

### Changes to `src/components/ThemeToggle.tsx`

1. **Smoother animation** - Use a spring-like cubic-bezier curve for the thumb slide (duration 500ms instead of 300ms)
2. **Track color transition** - Light mode: light gray track (`bg-muted`); Dark mode: dark track that blends with the dark UI (`bg-zinc-700`)
3. **Icon crossfade** - Both sun and moon icons are always rendered, with opacity transitions so they smoothly fade in/out instead of instantly swapping
4. **Subtle scale bounce** - Add a slight scale effect on the thumb during transition for a more tactile feel
5. **Better border styling** - Light mode gets a subtle gray border; dark mode gets a darker border matching the track

### Technical Details

- The track background will transition using `transition-colors duration-500`
- The thumb uses `transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]` for a slight overshoot/bounce
- Both Sun and Moon icons will be absolutely positioned inside the thumb with opposing opacity transitions
- No new dependencies needed - purely CSS transitions with the existing Tailwind setup

