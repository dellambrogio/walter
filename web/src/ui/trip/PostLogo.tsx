import { POST_BLACK, POST_RED, POST_YELLOW } from './postMark'

/** The Swiss Post logo, PostBus's too: the red cross and the P on yellow. Of 2023, as on Wikimedia Commons ("Swiss Post logo 2023.svg") */
export const PostLogo = ({ size = 18 }: { size?: number }) => (
  <svg className="post-logo" viewBox="0 0 56 56" width={size} height={size} aria-hidden="true">
    <rect width="56" height="56" fill={POST_YELLOW} />
    <path fill="#f00" d={POST_RED} />
    <path fill="#000" d={POST_BLACK} />
  </svg>
)
