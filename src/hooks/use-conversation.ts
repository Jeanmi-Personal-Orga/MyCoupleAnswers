import { useCallback, useEffect, useRef, useState } from 'react';

import { fetchItems, subscribeToNewItems, type Item } from '@/lib/items';

const PAGE = 40;

/**
 * Historique du couple (tout, ou seulement un type), du plus récent au plus ancien :
 * première page au montage, pages plus anciennes à la demande, nouveaux envois en direct.
 */
export function useConversation(coupleId: string | null | undefined, type?: Item['type']) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    if (!coupleId) return;
    // (chaque onglet a sa propre instance : pas besoin de remettre « loading » à vrai ici)
    let cancelled = false;
    fetchItems(coupleId, { type, limit: PAGE })
      .then((page) => {
        if (cancelled) return;
        setItems(page);
        setDone(page.length < PAGE);
      })
      .catch((e) => console.warn('Conversation indisponible', e))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [coupleId, type]);

  useEffect(() => {
    if (!coupleId) return;
    return subscribeToNewItems(coupleId, (item) => {
      if (type && item.type !== type) return;
      setItems((current) => (current.some((i) => i.id === item.id) ? current : [item, ...current]));
    });
  }, [coupleId, type]);

  const loadMore = useCallback(async () => {
    if (!coupleId || done || busy.current || items.length === 0) return;
    busy.current = true;
    setLoadingMore(true);
    try {
      const page = await fetchItems(coupleId, { type, before: items[items.length - 1].created_at, limit: PAGE });
      setItems((current) => [...current, ...page.filter((p) => !current.some((c) => c.id === p.id))]);
      setDone(page.length < PAGE);
    } catch (e) {
      console.warn('Historique indisponible', e);
    } finally {
      busy.current = false;
      setLoadingMore(false);
    }
  }, [coupleId, done, items, type]);

  /** Ajoute tout de suite un envoi fait depuis ce téléphone (sans attendre le temps réel). */
  const addLocal = useCallback((item: Item) => {
    setItems((current) => (current.some((i) => i.id === item.id) ? current : [item, ...current]));
  }, []);

  return { items, loading, loadingMore, loadMore, addLocal };
}
