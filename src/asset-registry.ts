const assetBase = import.meta.env.BASE_URL.replace(/\/$/, '');

export function cardGameAssetUrl(path: string) {
  return `${assetBase}/${path.replace(/^\//, '')}`;
}
