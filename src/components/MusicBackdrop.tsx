import { publicAsset } from '../publicAsset';

/** Full-viewport sheet-music photo behind the home menu. */
export function MusicBackdrop() {
  return (
    <div
      className="music-backdrop"
      style={{ backgroundImage: `url(${publicAsset('menu-bg.jpg')})` }}
      aria-hidden="true"
    />
  );
}
