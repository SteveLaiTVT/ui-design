import { useControllable, Surface } from './core.js'
import type { ReactNode } from 'react'
import type { Material, CheckedProps } from './core.js'
import { Switch, Slider } from './controls.js'
import type { SwitchProps, SliderProps } from './controls.js'
import { Avatar } from './display.js'
import type { AvatarProps } from './display.js'
import { Button, IconButton } from './actions.js'
import { BadgeCheck, Check, Heart, Plus, ShoppingBag } from 'lucide-react'
import { clsx } from 'clsx'

export type ControlItem = { label: string; icon: ReactNode; divider?: boolean; key?: string } & (
  | { type: 'switch'; props?: Omit<SwitchProps, 'label'> }
  | { type: 'slider'; props?: Omit<SliderProps, 'label' | 'showValue'> }
)
export type ControlPanelProps = {
  items: ReadonlyArray<ControlItem>
  variant?: 'plain' | 'soft' | 'cards'
  className?: string
  'aria-label'?: string
}
export function ControlPanel({
  items,
  variant = 'plain',
  className,
  'aria-label': label = '快捷控制',
}: ControlPanelProps) {
  return (
    <div
      className={clsx('lu-control-panel', className)}
      role="group"
      aria-label={label}
      data-variant={variant}
    >
      {items.map((item) => (
        <div className="lu-control" key={item.key ?? item.label} data-divider={item.divider}>
          <span className="lu-control-icon" aria-hidden>
            {item.icon}
          </span>
          {item.type === 'switch' ? (
            <>
              <span>{item.label}</span>
              <Switch aria-label={item.label} {...item.props} />
            </>
          ) : (
            <Slider aria-label={item.label} {...item.props} />
          )}
        </div>
      ))}
    </div>
  )
}

export interface ProfileCardProps extends CheckedProps {
  avatar: AvatarProps
  name: string
  bio?: ReactNode
  verified?: boolean
  variant?: 'horizontal' | 'vertical' | 'compact'
  material?: Material
  className?: string
  labels?: [string, string]
}
export function ProfileCard({
  avatar,
  name,
  bio,
  verified,
  variant = 'horizontal',
  material = 'solid',
  checked,
  defaultChecked = false,
  onCheckedChange,
  className,
  labels = ['关注', '已关注'],
}: ProfileCardProps) {
  const [following, set] = useControllable(checked, defaultChecked, onCheckedChange)
  return (
    <Surface material={material} className={clsx('lu-profile', className)} data-variant={variant}>
      <Avatar
        alt={name}
        size={variant === 'vertical' ? 68 : variant === 'compact' ? 36 : 48}
        {...avatar}
      />
      <div>
        <strong>
          {name}
          {verified && <BadgeCheck aria-label="已认证" />}
        </strong>
        {bio && variant !== 'compact' && <span>{bio}</span>}
      </div>
      <Button
        intent={following ? 'neutral' : 'primary'}
        variant={following ? 'tonal' : 'solid'}
        size="sm"
        leading={following ? <Check /> : <Plus />}
        aria-pressed={following}
        onClick={() => set(!following)}
      >
        {following ? labels[1] : labels[0]}
      </Button>
    </Surface>
  )
}

export interface ProductCardProps extends CheckedProps {
  src: string
  title: string
  price: ReactNode
  description?: ReactNode
  badge?: ReactNode
  variant?: 'horizontal' | 'vertical' | 'compact'
  material?: Material
  className?: string
  onAdd?: () => void
  action?: ReactNode
  showFavorite?: boolean
}
export function ProductCard({
  src,
  title,
  price,
  description,
  badge,
  variant = 'horizontal',
  material = 'solid',
  className,
  checked,
  defaultChecked = false,
  onCheckedChange,
  onAdd,
  action,
  showFavorite = true,
}: ProductCardProps) {
  const [favorite, set] = useControllable(checked, defaultChecked, onCheckedChange)
  return (
    <Surface material={material} className={clsx('lu-product', className)} data-variant={variant}>
      <div className="lu-product-image">
        <img src={src} alt={title} />
        {showFavorite && (
          <IconButton
            variant="elevated"
            size="sm"
            aria-label={favorite ? '取消收藏商品' : '收藏商品'}
            aria-pressed={favorite}
            onClick={() => set(!favorite)}
          >
            <Heart fill={favorite ? 'currentColor' : 'none'} />
          </IconButton>
        )}
      </div>
      <div className="lu-product-info">
        {badge}
        <strong>{title}</strong>
        {description && <span>{description}</span>}
        <div className="lu-product-buy">
          <b>{price}</b>
          {action ??
            (onAdd && (
              <IconButton
                aria-label="加入购物袋"
                intent="primary"
                variant="solid"
                size="sm"
                onClick={onAdd}
              >
                <ShoppingBag />
              </IconButton>
            ))}
        </div>
      </div>
    </Surface>
  )
}
