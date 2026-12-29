'use client';
import { createContext } from 'react';
import type { WatchAnimeCatalogMeta } from '@/lib/api/anime-info';

export const WatchMetadata =
  createContext<Promise<WatchAnimeCatalogMeta | null> | null>(null);
