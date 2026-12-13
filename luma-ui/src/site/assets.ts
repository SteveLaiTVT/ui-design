import lake from '../art/lake.webp'
import alps from '../art/alps.webp'
import cosmos from '../art/cosmos.webp'
import cove from '../art/cove.webp'
import dusk from '../art/dusk.webp'
import tides from '../art/tides.webp'
import headphones from '../art/headphones.webp'
import face1 from '../art/face1.webp'
import face2 from '../art/face2.webp'
import face3 from '../art/face3.webp'
import face4 from '../art/face4.webp'
import face5 from '../art/face5.webp'
import face6 from '../art/face6.webp'
import violet from '../art/violet.mp3'
import shore from '../art/shore.mp3'
import bloom from '../art/bloom.mp3'

export const art = { lake, alps, cosmos, cove, dusk, tides, headphones }
export const portraits = [face1, face2, face3, face4, face5, face6].map((src, i) => ({
  src,
  alt: ['林夏', 'Theo', '陈屿', 'Emma', 'Jo', 'Noah'][i],
}))
export const tracks = [
  { title: 'Violet Hour', artist: 'Mira Lane', cover: dusk, src: violet, duration: 144 },
  { title: 'Slow Tides', artist: 'Luma Studio', cover: tides, src: shore, duration: 120 },
  { title: 'Golden Bloom', artist: 'Theo Bay', cover: cosmos, src: bloom, duration: 160 },
]
export const wallpapers = [
  { src: lake, alt: '暮光湖畔' },
  { src: alps, alt: '雪山牧场' },
  { src: cosmos, alt: '橙色花海' },
  { src: cove, alt: '蔚蓝海湾' },
]
