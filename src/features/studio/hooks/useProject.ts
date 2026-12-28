import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PROJECT, projectSchema, type Project } from '../project';

const STORAGE_KEY = 'storyloop.project.v1';
const SAVE_DELAY = 400;

function readSaved(): Project {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_PROJECT;
    const result = projectSchema.safeParse(JSON.parse(saved));
    return result.success ? result.data : DEFAULT_PROJECT;
  } catch {
    return DEFAULT_PROJECT;
  }
}

export interface ProjectStore {
  project: Project;
  update: (patch: Partial<Project>) => void;
}

/** The draft and settings, kept in this browser only. */
export function useProject(): ProjectStore {
  const [project, setProject] = useState(readSaved);
  const update = useCallback((patch: Partial<Project>) => {
    setProject((current) => ({ ...current, ...patch }));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
      } catch {
        // Storage blocked or full. The draft stays in memory for this visit.
      }
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [project]);

  return { project, update };
}
