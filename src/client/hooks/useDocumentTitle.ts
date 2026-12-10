import { useEffect } from 'react';

const SITE_NAME = 'Vanguard Atelier';

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const clean = title.trim();
    document.title = clean ? `${clean} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
