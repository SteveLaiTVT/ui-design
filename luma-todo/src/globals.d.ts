declare global {
  interface Window {
    __ART__: Record<string, string>
    __HOME__: string
    __INSIDE__?: boolean
    __POSTURE__?: 'book' | 'table' | 'flat'
    __SERVICE__?: boolean
    __FRAME_URL__?: string
  }
}
export {}
