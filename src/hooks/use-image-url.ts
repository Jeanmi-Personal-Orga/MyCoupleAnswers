import { useEffect, useState } from 'react';

import { getImageUrl } from '@/lib/items';

/** URL affichable d'une photo du bucket privé (null pendant le chargement). */
export function useImageUrl(path: string | null | undefined) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    getImageUrl(path).then((url) => !cancelled && setUri(url));
    return () => {
      cancelled = true;
    };
  }, [path]);
  return uri;
}
