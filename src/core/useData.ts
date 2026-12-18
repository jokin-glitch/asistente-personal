import { useEffect, useState } from 'react';

import { onDataChanged } from './db';

/** Ejecuta `load` y lo repite cada vez que cambian los datos locales. */
export function useData<T>(load: () => T): [T, () => void] {
  const [value, setValue] = useState<T>(load);
  useEffect(() => {
    const refresh = () => setValue(load());
    return onDataChanged(refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [value, () => setValue(load())];
}
