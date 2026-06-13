const assetBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function voidDeckAssetUrl(path: string) {
  return `${assetBase}/${path.replace(/^\//, '')}`;
}
