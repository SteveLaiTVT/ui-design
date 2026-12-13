import { components, defaults } from '../../src/site/catalog'
import type { ComponentId, Settings } from '../../src/site/catalog'

export type Variation = { id: ComponentId; props: Settings; settings: Settings }
const axes: Partial<Record<ComponentId, Record<string, string[]>>> = {
  Button: {
    variant: ['solid', 'tonal', 'outline', 'ghost', 'elevated', 'liquid'],
    size: ['sm', 'md', 'lg'],
    state: ['default', 'loading', 'disabled'],
  },
  MusicPlayer: { variant: ['liquid', 'compact', 'solid', 'immersive'] },
  ControlPanel: { variant: ['plain', 'soft', 'cards'] },
  ImageCard: { variant: ['overlay', 'glass', 'stacked'] },
  Input: {
    variant: ['outline', 'filled', 'underline'],
    state: ['normal', 'focus', 'success', 'error', 'disabled'],
  },
  TabBar: { variant: ['liquid', 'floating', 'flat'], showLabels: ['true', 'false'] },
  Chip: { variant: ['tonal', 'solid', 'outline'], state: ['selected', 'default', 'remove'] },
  Avatar: {
    shape: ['circle', 'rounded'],
    size: ['xs', 'sm', 'md', 'lg', 'xl'],
    status: ['none', 'online'],
  },
  Progress: { variant: ['line', 'ring', 'meter'], intent: ['primary', 'success', 'warning'] },
  Segmented: { variant: ['soft', 'solid', 'liquid'], shape: ['pill', 'rounded'] },
  ProductCard: { variant: ['horizontal', 'vertical', 'compact'] },
  Rating: { variant: ['star', 'heart', 'like'], size: ['sm', 'md', 'lg'] },
  Switch: {
    variant: ['solid', 'symbol', 'slim'],
    size: ['sm', 'md', 'lg'],
    state: ['on', 'off', 'disabled'],
  },
  Slider: { variant: ['standard', 'thin', 'filled'], size: ['sm', 'md', 'lg'] },
  Checkbox: { shape: ['rounded', 'circle'], state: ['on', 'off', 'mixed', 'disabled'] },
  Carousel: { controls: ['both', 'dots', 'arrows'] },
  Tag: {
    variant: ['tonal', 'outline', 'solid'],
    intent: ['primary', 'neutral', 'info', 'success', 'warning', 'danger'],
  },
  RadioGroup: { variant: ['plain', 'card'], layout: ['column', 'row'] },
  Stepper: { variant: ['soft', 'outline', 'separate'], size: ['sm', 'md', 'lg'] },
  SearchBar: { variant: ['filled', 'outline', 'underline'], state: ['default', 'query'] },
  Badge: { count: ['3', '28', '109', 'dot'] },
  PinInput: { variant: ['outline', 'filled', 'underline'], length: ['4', '6'] },
  Select: { variant: ['outline', 'filled', 'underline'], state: ['empty', 'selected'] },
  Tabs: { variant: ['underline', 'pills', 'segmented'] },
  ListItem: { size: ['sm', 'md', 'lg'], arrow: ['true', 'false'] },
  Textarea: { variant: ['outline', 'filled', 'underline'] },
  TopBar: { material: ['solid', 'soft', 'frosted', 'liquid'] },
  Alert: { variant: ['tonal', 'outline', 'solid'], intent: ['success', 'info', 'warning', 'danger'] },
  Toast: { intent: ['success', 'info', 'warning', 'danger'] },
  Dialog: { material: ['solid', 'frosted', 'liquid'] },
  Sheet: { side: ['bottom', 'right'] },
  Menu: { danger: ['true', 'false'] },
  Popover: { material: ['elevated', 'frosted', 'liquid'] },
  Accordion: { variant: ['line', 'cards', 'soft'], state: ['open', 'closed'] },
  Pagination: { variant: ['tonal', 'solid', 'compact'] },
  EmptyState: { view: ['favorite', 'search', 'bag'] },
  Surface: { material: ['solid', 'soft', 'outline', 'elevated', 'frosted', 'liquid'] },
  Skeleton: { variant: ['text', 'block', 'circle'] },
  Tooltip: { side: ['top', 'bottom', 'left', 'right'] },
  Calendar: { variant: ['circle', 'rounded', 'soft'] },
  DatePicker: { variant: ['outline', 'filled', 'soft'] },
  ProfileCard: { variant: ['horizontal', 'vertical', 'compact'], state: ['follow', 'following'] },
}

export const collections = components.map((item) => {
  const dimensions = axes[item.id] ?? {}
  const combinations: Settings[] = Object.entries(dimensions).reduce<Settings[]>(
    (rows, [key, values]) => rows.flatMap((row) => values.map((value) => ({ ...row, [key]: value }))),
    [{}],
  )
  return {
    item,
    variants: combinations.map((props) => {
      const settings = { ...defaults(item), ...props }
      if (props.state === 'loading') settings.loading = 'true'
      if (props.state === 'disabled') settings.disabled = 'true'
      if (props.count === 'dot') {
        settings.count = '1'
        settings.dot = 'true'
      }
      return { id: item.id, settings, props } as Variation
    }),
  }
})
